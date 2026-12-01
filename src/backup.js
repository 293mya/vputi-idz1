export const BACKUP_FORMAT = 'vputi-backup'
export const BACKUP_VERSION = 1
export const MAX_BACKUP_SIZE = 50 * 1024 * 1024

const MAX_TICKET_SIZE = 10 * 1024 * 1024
const MAX_TRIPS = 200

function bytesToBase64(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

function base64ToBytes(value) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function backupError(message) {
  return new Error(message)
}

async function serializeTrip(trip) {
  if (!(trip.ticketBlob instanceof Blob)) throw backupError('В одной из поездок не найден PDF-билет.')
  if (trip.ticketBlob.size > MAX_TICKET_SIZE) throw backupError('Размер PDF в резервной копии превышает 10 МБ.')

  const { ticketBlob, ticketUrl: _temporaryUrl, ...data } = trip
  return {
    ...data,
    ticket: {
      name: typeof trip.ticketName === 'string' ? trip.ticketName : 'ticket.pdf',
      type: ticketBlob.type || 'application/pdf',
      data: bytesToBase64(new Uint8Array(await ticketBlob.arrayBuffer())),
    },
  }
}

export async function createBackup(trips) {
  if (!Array.isArray(trips) || trips.length > MAX_TRIPS) throw backupError('Не удалось подготовить резервную копию поездок.')
  const serializedTrips = await Promise.all(trips.map(serializeTrip))
  const backup = JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    trips: serializedTrips,
  })
  if (new Blob([backup]).size > MAX_BACKUP_SIZE) throw backupError('Резервная копия превышает 50 МБ.')
  return backup
}

function restoreTrip(item, knownIds) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) throw backupError('В резервной копии есть повреждённая поездка.')
  const { ticket, ticketUrl: _temporaryUrl, ...trip } = item
  if (typeof trip.id !== 'string' || !trip.id || knownIds.has(trip.id)) throw backupError('В резервной копии указаны некорректные идентификаторы поездок.')
  if (!ticket || typeof ticket !== 'object' || typeof ticket.name !== 'string' || typeof ticket.data !== 'string') {
    throw backupError('В резервной копии есть поездка без PDF-билета.')
  }

  let bytes
  try {
    bytes = base64ToBytes(ticket.data)
  } catch {
    throw backupError('PDF в резервной копии повреждён.')
  }
  if (bytes.byteLength > MAX_TICKET_SIZE) throw backupError('Размер PDF в резервной копии превышает 10 МБ.')
  knownIds.add(trip.id)
  return {
    ...trip,
    ticketName: ticket.name,
    ticketBlob: new Blob([bytes], { type: ticket.type === 'application/pdf' ? ticket.type : 'application/pdf' }),
  }
}

export function parseBackup(text) {
  if (typeof text !== 'string' || new Blob([text]).size > MAX_BACKUP_SIZE) throw backupError('Резервная копия превышает 50 МБ.')
  let backup
  try {
    backup = JSON.parse(text)
  } catch {
    throw backupError('Не удалось прочитать JSON-файл резервной копии.')
  }
  if (!backup || backup.format !== BACKUP_FORMAT || backup.version !== BACKUP_VERSION || !Array.isArray(backup.trips)) {
    throw backupError('Выбранный файл не является резервной копией «впути».')
  }
  if (backup.trips.length > MAX_TRIPS) throw backupError('В резервной копии слишком много поездок.')

  const knownIds = new Set()
  return backup.trips.map((trip) => restoreTrip(trip, knownIds))
}
