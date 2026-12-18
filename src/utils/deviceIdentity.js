const DEVICE_ID_KEY = 'stanley-campus-bites-device-id'

export function getDeviceId() {
  let deviceId = window.localStorage.getItem(DEVICE_ID_KEY)
  if (deviceId) return deviceId

  if (window.crypto?.randomUUID) {
    deviceId = window.crypto.randomUUID()
  } else {
    const bytes = new Uint8Array(16)
    window.crypto.getRandomValues(bytes)
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'))
    deviceId = `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`
  }

  window.localStorage.setItem(DEVICE_ID_KEY, deviceId)
  return deviceId
}
