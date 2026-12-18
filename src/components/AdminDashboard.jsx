import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
  createFood,
  deleteFood,
  getAdminDashboard,
  getAdminOrders,
  getFoods,
  updateAdminOrderStatus,
  updateFood,
} from '../services/api'

const emptyFood = {
  name: '',
  price: '',
  category: 'Breakfast',
  description: '',
  image: '',
  available: true,
}

const orderStatuses = ['Received', 'Preparing', 'Ready for Pickup', 'Completed']

function AdminDashboard({ admin, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview')
  const [statistics, setStatistics] = useState(null)
  const [foods, setFoods] = useState([])
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [foodForm, setFoodForm] = useState(emptyFood)
  const [editingFoodId, setEditingFoodId] = useState(null)
  const [isFoodModalOpen, setIsFoodModalOpen] = useState(false)
  const [isSavingFood, setIsSavingFood] = useState(false)
  const [orderSearch, setOrderSearch] = useState('')

  useEffect(() => {
    let ignoreResponse = false

    async function loadDashboard() {
      try {
        const [dashboard, foodItems, allOrders] = await Promise.all([
          getAdminDashboard(),
          getFoods(),
          getAdminOrders(),
        ])
        if (!ignoreResponse) {
          setStatistics(dashboard.statistics)
          setFoods(foodItems)
          setOrders(allOrders)
        }
      } catch (loadError) {
        if (!ignoreResponse) setError(loadError.message)
      } finally {
        if (!ignoreResponse) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      ignoreResponse = true
    }
  }, [])

  const filteredOrders = useMemo(() => {
    const normalizedSearch = orderSearch.trim().toLowerCase()
    if (!normalizedSearch) return orders

    return orders.filter(
      (order) =>
        order.id.toLowerCase().includes(normalizedSearch) ||
        order.studentName.toLowerLowerCase().includes(normalizedSearch) ||
        order.phoneNumber.includes(normalizedSearch),
    )
  }, [orders, orderSearch])

  function openAddFood() {
    setEditingFoodId(null)
    setFoodForm(emptyFood)
    setIsFoodModalOpen(true)
  }

  function openEditFood(food) {
    setEditingFoodId(food.id)
    setFoodForm({
      name: food.name,
      price: String(food.price),
      category: food.category,
      description: food.description,
      image: food.image,
      available: food.available,
    })
    setIsFoodModalOpen(true)
  }

  async function handleSaveFood(event) {
    event.preventDefault()
    setIsSavingFood(true)
    setError('')

    const payload = {
      ...foodForm,
      price: Number(foodForm.price),
    }

    try {
      const savedFood = editingFoodId
        ? await updateFood(editingFoodId, payload)
        : await createFood(payload)

      setFoods((currentFoods) =>
        editingFoodId
          ? currentFoods.map((food) => (food.id === editingFoodId ? savedFood : food))
          : [...currentFoods, savedFood],
      )
      const previousFood = foods.find((food) => food.id === editingFoodId)
      const availableDelta =
        (savedFood.available ? 1 : 0) - (previousFood?.available ? 1 : 0)
      setStatistics((current) => ({
        ...current,
        totalFoods: editingFoodId ? current.totalFoods : current.totalFoods + 1,
        availableFoods: current.availableFoods + availableDelta,
      }))
      setIsFoodModalOpen(false)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSavingFood(false)
    }
  }

  async function handleDeleteFood(food) {
    if (!window.confirm(`Delete "${food.name}"? This cannot be undone.`)) return

    try {
      await deleteFood(food.id)
      setFoods((currentFoods) => currentFoods.filter((item) => item.id !== food.id))
      setStatistics((current) => ({
        ...current,
        totalFoods: current.totalFoods - 1,
        availableFoods: food.available ? current.availableFoods - 1 : current.availableFoods,
      }))
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  async function handleAvailability(food) {
    try {
      const updatedFood = await updateFood(food.id, { available: !food.available })
      setFoods((currentFoods) =>
        currentFoods.map((item) => (item.id === food.id ? updatedFood : item)),
      )
      setStatistics((current) => ({
        ...current,
        availableFoods: current.availableFoods + (updatedFood.available ? 1 : -1),
      }))
    } catch (availabilityError) {
      setError(availabilityError.message)
    }
  }

  async function handleOrderStatus(orderId, status) {
    try {
      const updatedOrder = await updateAdminOrderStatus(orderId, status)
      setOrders((currentOrders) =>
        currentOrders.map((order) => (order.id === orderId ? updatedOrder : order)),
      )
      setStatistics((current) => {
        const previousOrder = orders.find((order) => order.id === orderId)
        const completedDelta =
          previousOrder?.status === 'Completed'
            ? status === 'Completed'
              ? 0
              : -previousOrder.total
            : status === 'Completed'
              ? updatedOrder.total
              : 0
        const pendingDelta =
          previousOrder?.status === 'Completed' && status !== 'Completed'
            ? 1
            : previousOrder?.status !== 'Completed' && status === 'Completed'
              ? -1
              : 0

        return {
          ...current,
          revenue: current.revenue + completedDelta,
          pendingOrders: current.pendingOrders + pendingDelta,
        }
      })
    } catch (statusError) {
      setError(statusError.message)
    }
  }

  if (isLoading) {
    return <div className="admin-loading">Loading admin dashboard...</div>
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/" aria-label="Stanley Campus Bites home">
          <span className="brand-mark">SC</span>
          <span>
            <strong>Stanley Campus Bites</strong>
            <small>SCETW Canteen</small>
          </span>
        </a>

        <nav aria-label="Admin navigation">
          <button
            className={activeTab === 'overview' ? 'active' : ''}
            type="button"
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={activeTab === 'foods' ? 'active' : ''}
            type="button"
            onClick={() => setActiveTab('foods')}
          >
            Food management
          </button>
          <button
            className={activeTab === 'orders' ? 'active' : ''}
            type="button"
            onClick={() => setActiveTab('orders')}
          >
            Orders
          </button>
        </nav>

        <div className="admin-user">
          <span>{admin.username.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{admin.username}</strong>
            <small>Canteen administrator</small>
          </div>
          <button type="button" onClick={onLogout}>Logout</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <span className="section-kicker">Canteen administration</span>
            <h1>{activeTab === 'overview' ? 'Dashboard overview' : activeTab === 'foods' ? 'Food management' : 'Student orders'}</h1>
          </div>
          {activeTab === 'foods' && (
            <button className="admin-primary-button" type="button" onClick={openAddFood}>
              + Add food item
            </button>
          )}
        </header>

        {error && (
          <div className="admin-alert" role="alert">
            {error}
            <button type="button" onClick={() => setError('')} aria-label="Dismiss">×</button>
          </div>
        )}

        {activeTab === 'overview' && (
          <>
            <section className="admin-stat-grid">
              <article>
                <span>Total orders</span>
                <strong>{statistics?.totalOrders ?? 0}</strong>
                <small>{statistics?.pendingOrders ?? 0} currently active</small>
              </article>
              <article>
                <span>Completed revenue</span>
                <strong>₹{statistics?.revenue ?? 0}</strong>
                <small>From completed orders</small>
              </article>
              <article>
                <span>Food items</span>
                <strong>{statistics?.totalFoods ?? 0}</strong>
                <small>{statistics?.availableFoods ?? 0} currently available</small>
              </article>
              <article>
                <span>Pending orders</span>
                <strong>{statistics?.pendingOrders ?? 0}</strong>
                <small>Awaiting completion</small>
              </article>
            </section>

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="section-kicker">Recent activity</span>
                  <h2>Latest orders</h2>
                </div>
                <button type="button" onClick={() => setActiveTab('orders')}>View all</button>
              </div>
              <OrderTable
                orders={orders.slice(0, 5)}
                onStatusChange={handleOrderStatus}
              />
            </section>
          </>
        )}

        {activeTab === 'foods' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="section-kicker">Menu catalogue</span>
                <h2>{foods.length} food items</h2>
              </div>
            </div>
            <div className="admin-food-grid">
              {foods.map((food) => (
                <article className="admin-food-card" key={food.id}>
                  <img src={food.image} alt={food.name} />
                  <div>
                    <div className="admin-food-title">
                      <div>
                        <span>{food.category}</span>
                        <h3>{food.name}</h3>
                      </div>
                      <strong>₹{food.price}</strong>
                    </div>
                    <p>{food.description}</p>
                    <div className="admin-food-actions">
                      <button
                        className={food.available ? 'availability-on' : 'availability-off'}
                        type="button"
                        onClick={() => handleAvailability(food)}
                      >
                        {food.available ? 'Available' : 'Unavailable'}
                      </button>
                      <button type="button" onClick={() => openEditFood(food)}>Edit</button>
                      <button className="danger-link" type="button" onClick={() => handleDeleteFood(food)}>Delete</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="admin-panel">
            <div className="admin-panel-heading admin-orders-heading">
              <div>
                <span className="section-kicker">Order queue</span>
                <h2>All student orders</h2>
              </div>
              <input
                type="search"
                value={orderSearch}
                onChange={(event) => setOrderSearch(event.target.value)}
                placeholder="Search order, student or phone"
              />
            </div>
            <OrderTable orders={filteredOrders} onStatusChange={handleOrderStatus} />
          </section>
        )}
      </main>

      {isFoodModalOpen && (
        <div className="admin-modal-backdrop" role="presentation">
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="food-form-title">
            <div className="admin-modal-heading">
              <div>
                <span className="section-kicker">{editingFoodId ? 'Update item' : 'New menu item'}</span>
                <h2 id="food-form-title">{editingFoodId ? 'Edit food item' : 'Add food item'}</h2>
              </div>
              <button type="button" onClick={() => setIsFoodModalOpen(false)} aria-label="Close">×</button>
            </div>
            <form className="admin-food-form" onSubmit={handleSaveFood}>
              <label>
                Food name
                <input
                  value={foodForm.name}
                  onChange={(event) => setFoodForm({ ...foodForm, name: event.target.value })}
                  required
                />
              </label>
              <div className="admin-form-row">
                <label>
                  Price (₹)
                  <input
                    type="number"
                    min="0"
                    value={foodForm.price}
                    onChange={(event) => setFoodForm({ ...foodForm, price: event.target.value })}
                    required
                  />
                </label>
                <label>
                  Category
                  <select
                    value={foodForm.category}
                    onChange={(event) => setFoodForm({ ...foodForm, category: event.target.value })}
                  >
                    {['Breakfast', 'Lunch', 'Snacks', 'Fast Food', 'Beverages'].map((category) => (
                      <option value={category} key={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Description
                <textarea
                  value={foodForm.description}
                  onChange={(event) => setFoodForm({ ...foodForm, description: event.target.value })}
                  required
                />
              </label>
              <label>
                Image URL
                <input
                  type="url"
                  value={foodForm.image}
                  onChange={(event) => setFoodForm({ ...foodForm, image: event.target.value })}
                  required
                />
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={foodForm.available}
                  onChange={(event) => setFoodForm({ ...foodForm, available: event.target.checked })}
                />
                Food item is available
              </label>
              <button className="admin-primary-button" type="submit" disabled={isSavingFood}>
                {isSavingFood ? 'Saving...' : editingFoodId ? 'Save changes' : 'Add food item'}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

function OrderTable({ orders, onStatusChange }) {
  if (orders.length === 0) {
    return <div className="admin-empty-state">No orders found.</div>
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Student</th>
            <th>Items</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <strong>{order.id}</strong>
                <small>{new Date(order.createdAt).toLocaleString()}</small>
              </td>
              <td>
                <strong>{order.studentName}</strong>
                <small>{order.phoneNumber}</small>
              </td>
              <td>
                {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
              </td>
              <td><strong>₹{order.total}</strong></td>
              <td>
                <select
                  value={order.status}
                  onChange={(event) => onStatusChange(order.id, event.target.value)}
                >
                  {orderStatuses.map((status, index) => (
                    <option
                      value={status}
                      disabled={index < orderStatuses.indexOf(order.status)}
                      key={status}
                    >
                      {status}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

OrderTable.propTypes = {
  orders: PropTypes.arrayOf(PropTypes.object).isRequired,
  onStatusChange: PropTypes.func.isRequired,
}

AdminDashboard.propTypes = {
  admin: PropTypes.shape({
    username: PropTypes.string.isRequired,
  }).isRequired,
  onLogout: PropTypes.func.isRequired,
}

export default AdminDashboard
