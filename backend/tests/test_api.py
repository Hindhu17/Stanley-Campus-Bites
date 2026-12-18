import tempfile
import unittest
from pathlib import Path

from app import create_app


class CanteenApiTestCase(unittest.TestCase):
    device_id = '123e4567-e89b-42d3-a456-426614174000'

    def setUp(self):
        temporary_directory = tempfile.TemporaryDirectory()
        self.addCleanup(temporary_directory.cleanup)
        self.database_path = str(Path(temporary_directory.name) / 'test.db')
        self.app = create_app({'TESTING': True, 'DATABASE': self.database_path})
        self.client = self.app.test_client()

    def authenticate_admin(self):
        response = self.client.post(
            '/api/admin/login',
            json={'username': 'admin', 'password': 'StanleyAdmin@2026'},
        )
        self.assertEqual(response.status_code, 200)
        return response

    def test_health_and_seeded_foods(self):
        health_response = self.client.get('/api/health')
        foods_response = self.client.get('/api/foods')

        self.assertEqual(health_response.status_code, 200)
        self.assertEqual(foods_response.status_code, 200)
        self.assertEqual(len(foods_response.get_json()), 10)

    def test_create_retrieve_and_update_order(self):
        create_response = self.client.post(
            '/api/orders',
            json={
                'studentName': 'Test Student',
                'phoneNumber': '9876543210',
                'deviceId': self.device_id,
                'items': [{'foodId': 1, 'quantity': 2}],
            },
        )

        self.assertEqual(create_response.status_code, 201)
        order = create_response.get_json()
        self.assertEqual(order['status'], 'Received')
        self.assertEqual(order['total'], 140)
        self.assertEqual(order['itemCount'], 2)
        self.assertTrue(order['id'].startswith('SCETW-'))

        get_response = self.client.get(
            f"/api/orders/{order['id']}?deviceId={self.device_id}"
        )
        self.assertEqual(get_response.status_code, 200)
        self.assertEqual(get_response.get_json()['id'], order['id'])

        wrong_device_response = self.client.get(
            f"/api/orders/{order['id']}?deviceId=123e4567-e89b-42d3-a456-426614174001"
        )
        self.assertEqual(wrong_device_response.status_code, 404)

        my_orders_response = self.client.get(
            f'/api/my-orders/{self.device_id}'
        )
        self.assertEqual(my_orders_response.status_code, 200)
        self.assertIn(order['id'], [item['id'] for item in my_orders_response.get_json()])

        status_response = self.client.patch(
            f"/api/orders/{order['id']}/status",
            json={'status': 'Preparing'},
        )
        self.assertEqual(status_response.status_code, 401)

        self.authenticate_admin()
        status_response = self.client.patch(
            f"/api/orders/{order['id']}/status",
            json={'status': 'Preparing'},
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.get_json()['status'], 'Preparing')

    def test_rejects_invalid_order_and_unavailable_food(self):
        invalid_response = self.client.post(
            '/api/orders',
            json={
                'studentName': 'A',
                'phoneNumber': '123',
                'deviceId': self.device_id,
                'items': [],
            },
        )
        unavailable_response = self.client.post(
            '/api/orders',
            json={
                'studentName': 'Test Student',
                'phoneNumber': '9876543210',
                'deviceId': self.device_id,
                'items': [{'foodId': 6, 'quantity': 1}],
            },
        )

        self.assertEqual(invalid_response.status_code, 400)
        self.assertEqual(unavailable_response.status_code, 400)

    def test_food_management_and_status_validation(self):
        unauthorized_response = self.client.post(
            '/api/foods',
            json={
                'name': 'Unauthorized Item',
                'category': 'Snacks',
                'price': 50,
                'available': True,
                'description': 'Should not be created',
                'image': 'https://example.com/test.jpg',
            },
        )
        self.assertEqual(unauthorized_response.status_code, 401)

        self.authenticate_admin()
        create_response = self.client.post(
            '/api/foods',
            json={
                'name': 'Test Item',
                'category': 'Snacks',
                'price': 50,
                'available': True,
                'description': 'Test description',
                'image': 'https://example.com/test.jpg',
            },
        )
        self.assertEqual(create_response.status_code, 201)
        food_id = create_response.get_json()['id']

        update_response = self.client.patch(
            f'/api/foods/{food_id}',
            json={'price': 55, 'available': False},
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.get_json()['price'], 55)

        delete_response = self.client.delete(f'/api/foods/{food_id}')
        self.assertEqual(delete_response.status_code, 204)
        foods_response = self.client.get('/api/foods')
        self.assertNotIn(
            food_id,
            [food['id'] for food in foods_response.get_json()],
        )

        status_response = self.client.patch(
            '/api/orders/unknown/status',
            json={'status': 'Ready for Pickup'},
        )
        self.assertEqual(status_response.status_code, 404)

    def test_admin_dashboard_and_authentication(self):
        unauthorized_response = self.client.get('/api/admin/dashboard')
        self.assertEqual(unauthorized_response.status_code, 401)

        invalid_login = self.client.post(
            '/api/admin/login',
            json={'username': 'admin', 'password': 'wrong-password'},
        )
        self.assertEqual(invalid_login.status_code, 401)

        self.authenticate_admin()
        profile_response = self.client.get('/api/admin/me')
        dashboard_response = self.client.get('/api/admin/dashboard')
        orders_response = self.client.get('/api/admin/orders')
        logout_response = self.client.post('/api/admin/logout')

        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.get_json()['admin']['username'], 'admin')
        self.assertEqual(dashboard_response.status_code, 200)
        self.assertEqual(dashboard_response.get_json()['statistics']['totalFoods'], 10)
        self.assertEqual(orders_response.status_code, 200)
        self.assertEqual(logout_response.status_code, 200)
        self.assertEqual(self.client.get('/api/admin/dashboard').status_code, 401)


if __name__ == '__main__':
    unittest.main()
