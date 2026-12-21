import os
import re
import sqlite3
import uuid
from functools import wraps
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, request,request, current_app
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from seed_data import MENU_ITEMS

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = os.environ.get('DATABASE_PATH', str(BASE_DIR / 'canteen.db'))
ALLOWED_CATEGORIES = {'Breakfast', 'Lunch', 'Snacks', 'Fast Food', 'Beverages'}
ALLOWED_STATUSES = ('Received', 'Preparing', 'Ready for Pickup', 'Completed')
DEVICE_ID_PATTERN = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}')
ADMIN_SESSION_COOKIE = 'admin_session'


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_mapping(
        DATABASE=DATABASE_PATH,
        JSON_SORT_KEYS=False,
        SECRET_KEY=os.environ.get('ADMIN_SECRET_KEY', 'development-only-secret-change-me'),
        ADMIN_USERNAME=os.environ.get('ADMIN_USERNAME', 'admin'),
        ADMIN_PASSWORD=os.environ.get(
            'ADMIN_PASSWORD',
            'StanleyAdmin@2026',
        ),
        ADMIN_PASSWORD_CONFIGURED=bool(os.environ.get('ADMIN_PASSWORD')),
        SESSION_COOKIE_SECURE=os.environ.get('COOKIE_SECURE', '0') == '1',
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE='Lax',
    )
    if test_config:
        app.config.update(test_config)

        CORS(
            if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "https://stanley-campus-bites-1.onrender.com",
                    "http://localhost:5173",
                    "http://127.0.0.1:5173"
                ]
            }
        },
        supports_credentials=True,
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"]
    )

    with app.app_context():
        initialize_database()

    register_error_handlers(app)
    register_routes(app)
    return app

def get_db():
    connection = sqlite3.connect(current_app.config['DATABASE'])
    connection.row_factory = sqlite3.Row
    connection.execute('PRAGMA foreign_keys = ON')
    return connection


def initialize_database():
    database = Path(current_app.config['DATABASE'])
    database.parent.mkdir(parents=True, exist_ok=True)
f
    connection = get_db()
    try:
        schema = (BASE_DIR / 'schema.sql').read_text(encoding='utf-8')
        connection.executescript(schema)
        migrate_food_deletion(connection)
        migrate_device_id(connection)
        migrate_order_statuses(connection)

        food_count = connection.execute('SELECT COUNT(*) FROM foods').fetchone()[0]
        if food_count == 0:
            connection.executemany(
                '''
                INSERT INTO foods
                    (name, category, price, available, description, image)
                VALUES
                    (:name, :category, :price, :available, :description, :image)
                ''',
                MENU_ITEMS,
            )

        admin_count = connection.execute('SELECT COUNT(*) FROM admins').fetchone()[0]
        if admin_count == 0:
            connection.execute(
                '''
                INSERT INTO admins (username, password_hash)
                VALUES (?, ?)
                ''',
                (
                    current_app.config['ADMIN_USERNAME'].strip(),
                    generate_password_hash(current_app.config['ADMIN_PASSWORD']),
                ),
            )
        elif current_app.config['ADMIN_PASSWORD_CONFIGURED']:
            connection.execute(
                'UPDATE admins SET password_hash = ? WHERE username = ?',
                (
                    generate_password_hash(current_app.config['ADMIN_PASSWORD']),
                    current_app.config['ADMIN_USERNAME'].strip(),
                ),
            )

        connection.commit()
    finally:
        connection.close()


def register_error_handlers(app):
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify(error={'message': error.description}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify(error={'message': error.description}), 404

    @app.errorhandler(500)
    def internal_error(error):
        app.logger.exception('Unhandled server error', exc_info=error)
        return jsonify(error={'message': 'An unexpected server error occurred.'}), 500

    @app.errorhandler(401)
    def unauthorized(error):
        return jsonify(error={'message': error.description}), 401


(app):
    @app.get('/api/health')
    def health():
        return jsonify(status='ok')

    @app.get('/api/foods')
    def list_foods():
        category = request.args.get('category')
        search = request.args.get('search', '').strip().lower()
def register_routes
        if category and category != 'All' and category not in ALLOWED_CATEGORIES:
            return validation_error('category', 'Invalid food category.')

        query = 'SELECT * FROM foods WHERE deleted = 0'
        parameters = []
        conditions = []

        if category and category != 'All':
            conditions.append('category = ?')
            parameters.append(category)

        if search:
            conditions.append(
                '(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)'
            )
            search_pattern = f'%{search}%'
            parameters.extend([search_pattern, search_pattern, search_pattern])
if conditions:
    query += ' AND ' + ' AND '.join(conditions)

        query += ' ORDER BY id'
        connection = get_db()
        try:
            foods = [serialize_food(row) for row in connection.execute(query, parameters)]
        finally:
            connection.close()

        return jsonify(foods)

    @app.post('/api/admin/login')
    def admin_login():
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return validation_error('body', 'A JSON object is required.')

        username = payload.get('username')
        password = payload.get('password')
        if not isinstance(username, str) or not isinstance(password, str):
            return validation_error('credentials', 'Username and password are required.')

        connection = get_db()
        try:
            admin = connection.execute(
                'SELECT * FROM admins WHERE username = ?',
                (username.strip(),),
            ).fetchone()
        finally:
            connection.close()

        if admin is None or not check_password_hash(admin['password_hash'], password):
            return jsonify(error={'message': 'Invalid username or password.'}), 401

        serializer = get_session_serializer()
        token = serializer.dumps({'username': admin['username']})
        response = jsonify(
            admin={'username': admin['username']},
        )
        response.set_cookie(
            ADMIN_SESSION_COOKIE,
            token,
            httponly=True,
            secure=current_app.config['SESSION_COOKIE_SECURE'],
            samesite=current_app.config['SESSION_COOKIE_SAMESITE'],
            max_age=8 * 60 * 60,
        )
        return response

    @app.post('/api/admin/logout')
    @admin_required
    def admin_logout():
        response = jsonify(message='Logged out.')
        response.delete_cookie(ADMIN_SESSION_COOKIE, samesite='Lax')
        return response

    @app.get('/api/admin/me')
    @admin_required
    def admin_me():
        return jsonify(admin={'username': request.admin_username})

    @app.get('/api/admin/dashboard')
    @admin_required
    def admin_dashboard():
        connection = get_db()
        try:
            total_orders = connection.execute(
                'SELECT COUNT(*) FROM orders',
            ).fetchone()[0]
            revenue = connection.execute(
                "SELECT COALESCE(SUM(total), 0) FROM orders WHERE status = 'Completed'",
            ).fetchone()[0]
            total_foods = connection.execute(
                'SELECT COUNT(*) FROM foods',
            ).fetchone()[0]
            available_foods = connection.execute(
                'SELECT COUNT(*) FROM foods WHERE available = 1',
            ).fetchone()[0]
            pending_orders = connection.execute(
                "SELECT COUNT(*) FROM orders WHERE status != 'Completed'",
            ).fetchone()[0]
        finally:
            connection.close()

        return jsonify(
            statistics={
                'totalOrders': total_orders,
                'revenue': revenue,
                'totalFoods': total_foods,
                'availableFoods': available_foods,
                'pendingOrders': pending_orders,
            },
        )

    @app.get('/api/admin/orders')
    @admin_required
    def list_admin_orders():
        connection = get_db()
        try:
            order_rows = connection.execute(
                'SELECT id FROM orders ORDER BY created_at DESC',
            ).fetchall()
            orders = [fetch_order(connection, row['id']) for row in order_rows]
        finally:
            connection.close()

        return jsonify(orders)

    @app.post('/api/foods')
    @admin_required
    def create_food():
        payload = request.get_json(silent=True)
        error = validate_food(payload)
        if error:
            return error

        connection = get_db()
        try:
            cursor = connection.execute(
                '''
                INSERT INTO foods
                    (name, category, price, available, description, image)
                VALUES (?, ?, ?, ?, ?, ?)
                ''',
                (
                    payload['name'].strip(),
                    payload['category'],
                    payload['price'],
                    int(payload['available']),
                    payload['description'].strip(),
                    payload['image'].strip(),
                ),
            )
            connection.commit()
            food = connection.execute(
                'SELECT * FROM foods WHERE id = ?',
                (cursor.lastrowid,),
            ).fetchone()
        finally:
            connection.close()

        return jsonify(serialize_food(food)), 201

    @app.patch('/api/foods/<int:food_id>')
    @admin_required
    def update_food(food_id):
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or not payload:
            return validation_error('body', 'At least one food field is required.')

        allowed_fields = {'name', 'category', 'price', 'available', 'description', 'image'}
        unknown_fields = set(payload) - allowed_fields
        if unknown_fields:
            return validation_error(
                'body',
                f"Unsupported field(s): {', '.join(sorted(unknown_fields))}.",
            )

        candidate = dict(payload)
        connection = get_db()
        try:
            existing = connection.execute(
                'SELECT * FROM foods WHERE id = ?',
                (food_id,),
            ).fetchone()
            if existing is None:
                return jsonify(error={'message': 'Food item not found.'}), 404

            candidate = {
                key: existing[key]
                for key in allowed_fields
            } | candidate
            error = validate_food(candidate)
            if error:
                return error

            connection.execute(
                '''
                UPDATE foods
                SET name = ?, category = ?, price = ?, available = ?,
                    description = ?, image = ?
                WHERE id = ?
                ''',
                (
                    candidate['name'].strip(),
                    candidate['category'],
                    candidate['price'],
                    int(candidate['available']),
                    candidate['description'].strip(),
                    candidate['image'].strip(),
                    food_id,
                ),
            )
            connection.commit()
            updated = connection.execute(
                'SELECT * FROM foods WHERE id = ?',
                (food_id,),
            ).fetchone()
        finally:
            connection.close()

        return jsonify(serialize_food(updated))

    @app.delete('/api/foods/<int:food_id>')
    @admin_required
    def delete_food(food_id):
        connection = get_db()
        try:
            cursor = connection.execute(
                'UPDATE foods SET deleted = 1 WHERE id = ? AND deleted = 0',
                (food_id,),
            )
            connection.commit()
        finally:
            connection.close()

        if cursor.rowcount == 0:
            return jsonify(error={'message': 'Food item not found.'}), 404

        return '', 204

    @app.post('/api/orders')
    def create_order():
        payload = request.get_json(silent=True)
        error = validate_order(payload)
        if error:
            return error

        connection = get_db()
        try:
            food_ids = [item['foodId'] for item in payload['items']]
            placeholders = ','.join('?' for _ in food_ids)
            rows = connection.execute(
                f'SELECT * FROM foods WHERE id IN ({placeholders})',
                food_ids,
            ).fetchall()
            foods_by_id = {row['id']: row for row in rows}

            missing_ids = set(food_ids) - set(foods_by_id)
            if missing_ids:
                return validation_error(
                    'items',
                    f"Unknown food ID(s): {', '.join(map(str, sorted(missing_ids)))}.",
                )

            unavailable_ids = [
                food_id
                for food_id in food_ids
                if not foods_by_id[food_id]['available']
            ]
            if unavailable_ids:
                return validation_error(
                    'items',
                    f"Unavailable food ID(s): {', '.join(map(str, sorted(set(unavailable_ids))))}.",
                )

            total = sum(
                foods_by_id[item['foodId']]['price'] * item['quantity']
                for item in payload['items']
            )
            order_id = generate_order_id()

            connection.execute(
                '''
                INSERT INTO orders
                    (id, student_name, phone_number, device_id, status, total)
                VALUES (?, ?, ?, ?, 'Received', ?)
                ''',
                (
                    order_id,
                    payload['studentName'].strip(),
                    payload['phoneNumber'].strip(),
                    payload.get('deviceId', 'legacy'),
                    total,
                ),
            )
            connection.executemany(
                '''
                INSERT INTO order_items
                    (order_id, food_id, quantity, unit_price)
                VALUES (?, ?, ?, ?)
                ''',
                [
                    (
                        order_id,
                        item['foodId'],
                        item['quantity'],
                        foods_by_id[item['foodId']]['price'],
                    )
                    for item in payload['items']
                ],
            )
            connection.commit()
            order = fetch_order(connection, order_id)
        except sqlite3.IntegrityError as error:
            connection.rollback()
            return validation_error('order', str(error))
        finally:
            connection.close()

        return jsonify(order), 201

    @app.get('/api/orders/<order_id>')
    def get_order(order_id):
        device_id = request.args.get('deviceId', '')
        if not DEVICE_ID_PATTERN.fullmatch(device_id):
            return jsonify(error={'message': 'A valid device identifier is required.'}), 400

        connection = get_db()
        try:
            owner = connection.execute(
                'SELECT device_id FROM orders WHERE id = ?',
                (order_id,),
            ).fetchone()
            if owner is None or owner['device_id'] != device_id:
                return jsonify(error={'message': 'Order not found for this device.'}), 404
            order = fetch_order(connection, order_id)
        finally:
            connection.close()

        if order is None:
            return jsonify(error={'message': 'Order not found.'}), 404

        return jsonify(order)

    @app.get('/api/my-orders/<device_id>')
    def get_my_orders(device_id):
        if not DEVICE_ID_PATTERN.fullmatch(device_id):
            return jsonify(error={'message': 'A valid device identifier is required.'}), 400

        connection = get_db()
        try:
            order_rows = connection.execute(
                'SELECT id FROM orders WHERE device_id = ? ORDER BY created_at DESC',
                (device_id,),
            ).fetchall()
            orders = [fetch_order(connection, row['id']) for row in order_rows]
        finally:
            connection.close()

        return jsonify(orders)

    @app.patch('/api/orders/<order_id>/status')
    @admin_required
    def update_order_status(order_id):
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or payload.get('status') not in ALLOWED_STATUSES:
            return validation_error(
                'status',
                f"Status must be one of: {', '.join(ALLOWED_STATUSES)}.",
            )

        connection = get_db()
        try:
            existing = connection.execute(
                'SELECT status FROM orders WHERE id = ?',
                (order_id,),
            ).fetchone()
            if existing is None:
                return jsonify(error={'message': 'Order not found.'}), 404

            current_index = ALLOWED_STATUSES.index(existing['status'])
            requested_index = ALLOWED_STATUSES.index(payload['status'])
            if requested_index < current_index:
                return validation_error(
                    'status',
                    'Order status cannot move backwards.',
                )

            connection.execute(
                '''
                UPDATE orders
                SET status = ?, updated_at = ?
                WHERE id = ?
                ''',
                (
                    payload['status'],
                    datetime.now(timezone.utc).isoformat(),
                    order_id,
                ),
            )
            connection.commit()
            order = fetch_order(connection, order_id)
        finally:
            connection.close()

        return jsonify(order)


def serialize_food(row):
    return {
        'id': row['id'],
        'name': row['name'],
        'category': row['category'],
        'price': row['price'],
        'available': bool(row['available']),
        'description': row['description'],
        'image': row['image'],
    }


def get_session_serializer():
    return URLSafeTimedSerializer(
        current_app.config['SECRET_KEY'],
        salt='stanley-campus-bites-admin',
    )


def admin_required(view):
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        token = request.cookies.get(ADMIN_SESSION_COOKIE)
        if not token:
            return jsonify(error={'message': 'Admin authentication required.'}), 401

        try:
            session_data = get_session_serializer().loads(token, max_age=8 * 60 * 60)
        except (BadSignature, SignatureExpired):
            return jsonify(error={'message': 'Your admin session has expired.'}), 401

        username = session_data.get('username')
        connection = get_db()
        try:
            admin = connection.execute(
                'SELECT id FROM admins WHERE username = ?',
                (username,),
            ).fetchone()
        finally:
            connection.close()

        if admin is None:
            return jsonify(error={'message': 'Admin account is no longer available.'}), 401

        request.admin_username = username
        return view(*args, **kwargs)

    return wrapped_view


def migrate_order_statuses(connection):
    order_table = connection.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'orders'"
    ).fetchone()
    if order_table is None or "'Received'" in order_table['sql']:
        return

    connection.execute('PRAGMA foreign_keys = OFF')
    connection.executescript(
        '''
        CREATE TABLE orders_new (
            id TEXT PRIMARY KEY,
            student_name TEXT NOT NULL,
            phone_number TEXT NOT NULL,
            device_id TEXT NOT NULL DEFAULT 'legacy',
            status TEXT NOT NULL DEFAULT 'Received',
            total INTEGER NOT NULL CHECK (total >= 0),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK (status IN ('Received', 'Preparing', 'Ready for Pickup', 'Completed'))
        );

        INSERT INTO orders_new
            (id, student_name, phone_number, device_id, status, total, created_at, updated_at)
        SELECT
            id,
            student_name,
            phone_number,
            COALESCE(device_id, 'legacy'),
            CASE status
                WHEN 'Placed' THEN 'Received'
                WHEN 'Ready' THEN 'Ready for Pickup'
                ELSE status
            END,
            total,
            created_at,
            updated_at
        FROM orders;

        DROP TABLE orders;
        ALTER TABLE orders_new RENAME TO orders;
        '''
    )
    connection.execute('PRAGMA foreign_keys = ON')


def migrate_device_id(connection):
    columns = connection.execute('PRAGMA table_info(orders)').fetchall()
    if any(column['name'] == 'device_id' for column in columns):
        return
    connection.execute(
        "ALTER TABLE orders ADD COLUMN device_id TEXT NOT NULL DEFAULT 'legacy'"
    )


def migrate_food_deletion(connection):
    columns = connection.execute('PRAGMA table_info(foods)').fetchall()
    if any(column['name'] == 'deleted' for column in columns):
        return

    connection.execute(
        'ALTER TABLE foods ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0 '
        'CHECK (deleted IN (0, 1))'
    )


def fetch_order(connection, order_id):
    order_row = connection.execute(
        'SELECT * FROM orders WHERE id = ?',
        (order_id,),
    ).fetchone()
    if order_row is None:
        return None

    item_rows = connection.execute(
        '''
        SELECT oi.food_id, oi.quantity, oi.unit_price,
               f.name, f.category, f.description, f.image
        FROM order_items AS oi
        JOIN foods AS f ON f.id = oi.food_id
        WHERE oi.order_id = ?
        ORDER BY oi.id
        ''',
        (order_id,),
    ).fetchall()

    items = [
        {
            'foodId': row['food_id'],
            'name': row['name'],
            'category': row['category'],
            'description': row['description'],
            'image': row['image'],
            'quantity': row['quantity'],
            'unitPrice': row['unit_price'],
        }
        for row in item_rows
    ]

    return {
        'id': order_row['id'],
        'studentName': order_row['student_name'],
        'phoneNumber': order_row['phone_number'],
        'status': order_row['status'],
        'total': order_row['total'],
        'itemCount': sum(item['quantity'] for item in items),
        'items': items,
        'createdAt': order_row['created_at'],
        'updatedAt': order_row['updated_at'],
    }


def validate_food(payload):
    if not isinstance(payload, dict):
        return validation_error('body', 'A JSON object is required.')

    required_fields = {'name', 'category', 'price', 'available', 'description', 'image'}
    missing_fields = required_fields - set(payload)
    if missing_fields:
        return validation_error(
            'body',
            f"Missing field(s): {', '.join(sorted(missing_fields))}.",
        )

    if not isinstance(payload['name'], str) or not payload['name'].strip():
        return validation_error('name', 'Name is required.')
    if payload['category'] not in ALLOWED_CATEGORIES:
        return validation_error('category', 'Invalid food category.')
    if (
        isinstance(payload['price'], bool)
        or not isinstance(payload['price'], (int, float))
        or payload['price'] < 0
    ):
        return validation_error('price', 'Price must be a non-negative number.')
    if not isinstance(payload['available'], bool):
        return validation_error('available', 'Available must be true or false.')
    if not isinstance(payload['description'], str) or not payload['description'].strip():
        return validation_error('description', 'Description is required.')
    if not isinstance(payload['image'], str) or not payload['image'].strip():
        return validation_error('image', 'Image URL is required.')

    return None


def validate_order(payload):
    if not isinstance(payload, dict):
        return validation_error('body', 'A JSON object is required.')

    student_name = payload.get('studentName')
    phone_number = payload.get('phoneNumber')
    items = payload.get('items')
    device_id = payload.get('deviceId')

    if not isinstance(device_id, str) or not DEVICE_ID_PATTERN.fullmatch(device_id):
        return validation_error(
            'deviceId',
            'A valid device identifier is required.',
        )

    if not isinstance(student_name, str) or len(student_name.strip()) < 2:
        return validation_error('studentName', 'Student name is required.')
    if not isinstance(phone_number, str) or not re.fullmatch(r'[6-9]\d{9}', phone_number.strip()):
        return validation_error(
            'phoneNumber',
            'Phone number must be a valid 10-digit Indian mobile number.',
        )
    if not isinstance(items, list) or not items:
        return validation_error('items', 'At least one item is required.')
    if len(items) > 50:
        return validation_error('items', 'A maximum of 50 items is allowed.')

    seen_food_ids = set()
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            return validation_error('items', f'Item {index + 1} must be an object.')
        food_id = item.get('foodId')
        quantity = item.get('quantity')
        if isinstance(food_id, bool) or not isinstance(food_id, int) or food_id <= 0:
            return validation_error('items', f'Item {index + 1} has an invalid food ID.')
        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
            return validation_error('items', f'Item {index + 1} has an invalid quantity.')
        if quantity > 20:
            return validation_error('items', f'Item {index + 1} exceeds quantity limit 20.')
        if food_id in seen_food_ids:
            return validation_error('items', 'Duplicate food IDs are not allowed.')
        seen_food_ids.add(food_id)

    return None


def validation_error(field, message):
    return jsonify(error={'field': field, 'message': message}), 400


def generate_order_id():
    date_part = datetime.now(timezone.utc).strftime('%Y%m%d')
    unique_part = uuid.uuid4().hex[:6].upper()
    return f'SCETW-{date_part}-{unique_part}'


from flask import current_app


app = create_app()


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
