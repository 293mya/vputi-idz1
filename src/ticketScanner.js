const MONTHS = {
  января: '01',
  февраля: '02',
  марта: '03',
  апреля: '04',
  мая: '05',
  июня: '06',
  июля: '07',
  августа: '08',
  сентября: '09',
  октября: '10',
  ноября: '11',
  декабря: '12',
}

const ENGLISH_MONTHS = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
}

const AIRPORTS = {
  BCN: { city: 'Барселона', place: 'Аэропорт Эль-Прат, BCN', address: '08820 Эль-Прат-де-Льобрегат' },
  GRO: { city: 'Барселона', place: 'Аэропорт Жирона — Коста-Брава, GRO', address: '17185 Вилоби-д’Оньяр' },
  REU: { city: 'Барселона', place: 'Аэропорт Реус, REU', address: '43204 Реус' },
  LHR: { city: 'Лондон', place: 'Аэропорт Хитроу, LHR', address: 'Hounslow, TW6' },
  LGW: { city: 'Лондон', place: 'Аэропорт Гатвик, LGW', address: 'Horley, RH6' },
  STN: { city: 'Лондон', place: 'Аэропорт Станстед, STN', address: 'Bassingbourn Road' },
  LTN: { city: 'Лондон', place: 'Аэропорт Лутон, LTN', address: 'Airport Way, Luton' },
  BRU: { city: 'Брюссель', place: 'Аэропорт Брюсселя, BRU', address: 'Leopoldlaan, Zaventem' },
  CRL: { city: 'Брюссель', place: 'Аэропорт Шарлеруа, CRL', address: 'Rue des Fusillés, Charleroi' },
  MAD: { city: 'Мадрид', place: 'Аэропорт Барахас, MAD', address: 'Avenida de la Hispanidad' },
  AMS: { city: 'Амстердам', place: 'Аэропорт Схипхол, AMS', address: 'Evert van de Beekstraat 202' },
  JFK: { city: 'Нью-Йорк', place: 'Аэропорт имени Джона Кеннеди, JFK', address: 'Queens, New York' },
  NRT: { city: 'Токио', place: 'Аэропорт Нарита, NRT', address: 'Narita, Chiba' },
  SYD: { city: 'Сидней', place: 'Аэропорт Кингсфорд-Смит, SYD', address: 'Mascot, New South Wales' },
  DXB: { city: 'Дубай', place: 'Международный аэропорт Дубай, DXB', address: 'Dubai, UAE' },
  SVO: { city: 'Москва', place: 'Аэропорт Шереметьево, SVO', address: 'Химки, Московская область' },
  DME: { city: 'Москва', place: 'Аэропорт Домодедово, DME', address: 'Домодедово, Московская область' },
  VKO: { city: 'Москва', place: 'Аэропорт Внуково, VKO', address: 'Москва' },
  LED: { city: 'Санкт-Петербург', place: 'Аэропорт Пулково, LED', address: 'Санкт-Петербург' },
  OVB: { city: 'Новосибирск', place: 'Аэропорт Толмачёво, OVB', address: 'Обь, Новосибирская область' },
  KJA: { city: 'Красноярск', place: 'Аэропорт Красноярск, KJA', address: 'Красноярск' },
  LIS: { city: 'Лиссабон', place: 'Аэропорт Умберту Делгаду, LIS', address: 'Лиссабон, Португалия' },
}

function toIsoDate(day, monthName, year) {
  const month = MONTHS[monthName.toLocaleLowerCase('ru-RU')]
  return month ? `${year}-${month}-${String(day).padStart(2, '0')}` : ''
}

function toIsoNumericDate(day, month, year) {
  const parsedDay = Number(day)
  const parsedMonth = Number(month)
  if (!Number.isInteger(parsedDay) || !Number.isInteger(parsedMonth) || parsedDay < 1 || parsedDay > 31 || parsedMonth < 1 || parsedMonth > 12) return ''
  return `${year}-${String(parsedMonth).padStart(2, '0')}-${String(parsedDay).padStart(2, '0')}`
}

function toIsoCompactEnglishDate(day, monthName, year) {
  const month = ENGLISH_MONTHS[monthName.toUpperCase()]
  if (!month) return ''
  const fullYear = year.length === 2 ? `20${year}` : year
  return toIsoNumericDate(day, month, fullYear)
}

function getPdfCreationYear(creationDate) {
  const match = /^D:(20\d{2})/.exec(creationDate || '')
  return match ? Number(match[1]) : null
}

function cleanLocation(value) {
  return value.replace(/\s+/g, ' ').replace(/[,:;]+$/, '').trim()
}

function addRoute(fields, detected, originValue, destinationValue) {
  const origin = cleanLocation(originValue)
  const destination = cleanLocation(destinationValue)
  if (!origin || !destination) return false

  Object.assign(fields, {
    originCity: origin,
    originPlace: origin,
    destinationCity: destination,
    destinationPlace: destination,
  })
  detected.push(`Маршрут: ${origin} — ${destination}`)
  return true
}

function findGroundRoute(text) {
  const location = "([A-ZА-ЯЁ][A-ZА-ЯЁa-zа-яё .'-]{1,60}?)"
  const routeEnd = '(?=\\s+(?:\\d{1,2}\\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)|ДАТА|ВРЕМЯ|ОТПРАВЛЕНИЕ\\s+\\d|ПРИБЫТИЕ\\s+\\d|ПОЕЗД|АВТОБУС|TRAIN|BUS)|$)'
  const labelled = new RegExp(`(?:ОТКУДА|FROM)\\s*[:—–-]?\\s*${location}\\s+(?:КУДА|TO)\\s*[:—–-]?\\s*${location}${routeEnd}`, 'i').exec(text)
  if (labelled) return [labelled[1], labelled[2]]

  const titled = new RegExp(`(?:МАРШРУТ|НАПРАВЛЕНИЕ|ROUTE)\\s*[:—–-]?\\s*${location}\\s*(?:→|—|–|-)\\s*${location}${routeEnd}`, 'i').exec(text)
  if (titled) return [titled[1], titled[2]]

  const stationPair = new RegExp(`(?:СТАНЦИЯ|ВОКЗАЛ|ОСТАНОВКА|АВТОВОКЗАЛ)\\s+(?:ОТПРАВЛЕНИЯ|DEPARTURE)\\s*[:—–-]?\\s*${location}\\s+(?:СТАНЦИЯ|ВОКЗАЛ|ОСТАНОВКА|АВТОВОКЗАЛ)\\s+(?:ПРИБЫТИЯ|ARRIVAL)\\s*[:—–-]?\\s*${location}${routeEnd}`, 'i').exec(text)
  if (stationPair) return [stationPair[1], stationPair[2]]

  // Common European e-tickets (including Omio/ALSA) use these labels rather
  // than a single "route" line. Keep the values bounded by the next label so
  // that tables and legal text do not become part of a station name.
  const omioStops = /DEPARTURE\s*POINT\s*:?\s*([A-Z][A-Z .'-]{1,60}?)(?=\s+(?:CALLE|C\/|AV\.|DESTINATION\s+STATION))\s*[\s\S]{0,160}?DESTINATION\s+STATION\s*:?\s*([A-Z][A-Z .'-]{1,60}?)(?=\s+(?:CALLE|C\/|AV\.|PRICE|ROUTE|COMPANY|TICKET)|$)/i.exec(text)
  if (omioStops) return [omioStops[1], omioStops[2]]

  const groundStop = '(?:DEPARTURE\\s*POINT|ORIGIN|FROM|PUNTO\\s+DE\\s+SALIDA|SALIDA|DESTINATION(?:\\s+STATION)?|TO|PUNTO\\s+DE\\s+LLEGADA|LLEGADA)'
  const labelledLocation = "([A-ZА-ЯЁ][A-ZА-ЯЁa-zа-яё .'-]{1,60})"
  const labelledStops = new RegExp(`(?:DEPARTURE\\s*POINT|ORIGIN|FROM|PUNTO\\s+DE\\s+SALIDA|SALIDA)\\s*:?\\s*${labelledLocation}(?=\\s+${groundStop}\\s*:?)\\s+${groundStop}\\s*:?\\s*${labelledLocation}`, 'i').exec(text)
  return labelledStops ? [labelledStops[1], labelledStops[2]] : null
}

export function hasEnoughTicketData(fields) {
  const hasRoute = Boolean(fields.originCity && fields.destinationCity)
  const hasSchedule = Boolean(fields.date && fields.time)
  return hasRoute || hasSchedule
}

export function parseTicketText(text, { fallbackYear = null } = {}) {
  const normalized = text.replace(/\s+/g, ' ').trim()
  const fields = {}
  const detected = []

  const codes = [...normalized.matchAll(/\b[A-Z]{3}\b/g)]
    .map((match) => match[0])
    .filter((code, index, items) => AIRPORTS[code] && items.indexOf(code) === index)

  if (codes.length >= 2) {
    const origin = AIRPORTS[codes[0]]
    const destination = AIRPORTS[codes[1]]
    Object.assign(fields, {
      transport: 'plane',
      originCity: origin.city,
      originPlace: origin.place,
      originAddress: origin.address,
      destinationCity: destination.city,
      destinationPlace: destination.place,
      destinationAddress: destination.address,
    })
    detected.push(`Маршрут: ${origin.city} — ${destination.city}`)
  }

  const isBusTicket = /(?:автобус|автовокзал|автобús|autob[úu]s|autocar|\bbus\b|\bcoach\b)/i.test(normalized)
  const isTrainTicket = /(?:поезд|железнодорож|ж\/д|tren|\btrain\b|\brail\b)/i.test(normalized)
  if (!fields.transport && (isTrainTicket || isBusTicket)) {
    fields.transport = isBusTicket ? 'bus' : 'train'
    detected.push(`Транспорт: ${isBusTicket ? 'автобус' : 'поезд'}`)
    const route = findGroundRoute(normalized)
    if (route) addRoute(fields, detected, route[0], route[1])
  }

  const dateMatch = normalized.match(/\b(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+(20\d{2})\b/i)
  if (dateMatch) {
    fields.date = toIsoDate(dateMatch[1], dateMatch[2], dateMatch[3])
    detected.push(`Дата отправления: ${dateMatch[1]} ${dateMatch[2]} ${dateMatch[3]}`)
  }

  if (!fields.date) {
    const numericDateMatch = normalized.match(/(?:TRAVEL\s*DATE|DEPARTURE\s*DATE|FECHA(?:\s+DE\s+VIAJE)?|DATE)\s*:?\s*(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d{2})\b/i)
      || normalized.match(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d{2})\b/)
    if (numericDateMatch) {
      fields.date = toIsoNumericDate(numericDateMatch[1], numericDateMatch[2], numericDateMatch[3])
      if (fields.date) detected.push(`Дата отправления: ${numericDateMatch[1]}.${numericDateMatch[2]}.${numericDateMatch[3]}`)
    }
  }

  if (!fields.date) {
    const compactDateMatch = normalized.match(/\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2}|20\d{2})\b/i)
    if (compactDateMatch) {
      fields.date = toIsoCompactEnglishDate(compactDateMatch[1], compactDateMatch[2], compactDateMatch[3])
      if (fields.date) detected.push(`Дата отправления: ${compactDateMatch[1]} ${compactDateMatch[2]} ${compactDateMatch[3]}`)
    }
  }

  if (!fields.date && fallbackYear) {
    const shortEnglishDateMatch = normalized.match(/\b(?:MON|TUE|WED|THU|FRI|SAT|SUN)\w*\s+(\d{1,2})\s+(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:TEMBER)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\b/i)
    if (shortEnglishDateMatch) {
      fields.date = toIsoCompactEnglishDate(shortEnglishDateMatch[1], shortEnglishDateMatch[2].slice(0, 3), String(fallbackYear))
      if (fields.date) detected.push(`Дата отправления: ${shortEnglishDateMatch[1]} ${shortEnglishDateMatch[2]} ${fallbackYear}`)
    }
  }

  const arrivalDateMatch = normalized.match(/(?:ДАТА\s+(?:ПРИБЫТИЯ|ПРИЛ[ЕЁ]ТА)|ARRIVAL\s+DATE)\s*(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+(20\d{2})\b/i)
  if (arrivalDateMatch) {
    fields.arrivalDate = toIsoDate(arrivalDateMatch[1], arrivalDateMatch[2], arrivalDateMatch[3])
    detected.push(`Дата прибытия: ${arrivalDateMatch[1]} ${arrivalDateMatch[2]} ${arrivalDateMatch[3]}`)
  }

  const departureMatch = normalized.match(/(?:ВЫЛЕТ|ОТПРАВЛЕНИЕ|DEPARTURE|DEPARTS|DEP(?:\s+TIME)?)\s*:?\s*(\d{1,2}:\d{2})/i)
  if (departureMatch) {
    fields.time = departureMatch[1].padStart(5, '0')
    detected.push(`Время отправления: ${fields.time}`)
  }
  if (!fields.time) {
    const timeMatch = normalized.match(/(?:TIME|HORA|SALIDA|DEPARTURE)\s*:?\s*(\d{1,2}:\d{2})/i)
    if (timeMatch) {
      fields.time = timeMatch[1].padStart(5, '0')
      detected.push(`Время отправления: ${fields.time}`)
    }
  }

  const arrivalTimeMatch = normalized.match(/(?:ПРИБЫТИЕ|ПРИЛ[ЕЁ]Т|ARRIVAL|ARRIVES)\s*:?\s*(\d{1,2}:\d{2})/i)
  if (arrivalTimeMatch) {
    fields.arrivalTime = arrivalTimeMatch[1].padStart(5, '0')
    detected.push(`Время прибытия: ${fields.arrivalTime}`)
  }

  const flightMatch = normalized.match(/(?:РЕЙС|FLIGHT)\s*([A-Z0-9]{2,3}\s?\d{1,4})/i)
    || normalized.match(/\b(EJ[U]?[A-Z]?\s?\d{3,4})\b/i)
  const trainMatch = normalized.match(/(?:ПОЕЗД|TRAIN)\s*(?:№|N)?\s*(\d{1,5}[A-ZА-Я]?)/i)
  const busMatch = normalized.match(/(?:АВТОБУС|BUS|COACH)\s*(?:№|N)?\s*([A-ZА-Я]{0,3}\s?\d{1,5})/i)
  const terminalMatch = normalized.match(/(?:ТЕРМИНАЛ|TERMINAL)\s*([A-ZА-Я0-9-]+)/i)
  const platformMatch = normalized.match(/(?:ПЛАТФОРМА|ПУТЬ|PLATFORM|TRACK)\s*([A-ZА-Я0-9-]+)/i)
  if (flightMatch) { fields.travelNumber = flightMatch[1].replace(/\s/g, ''); detected.push(`Рейс: ${fields.travelNumber}`) }
  if (trainMatch) { fields.travelNumber = trainMatch[1]; detected.push(`Поезд: ${fields.travelNumber}`) }
  if (busMatch) { fields.travelNumber = busMatch[1].replace(/\s/g, ''); detected.push(`Автобус: ${fields.travelNumber}`) }
  if (terminalMatch) { fields.terminal = terminalMatch[1]; detected.push(`Терминал: ${fields.terminal}`) }
  if (platformMatch) { fields.platform = platformMatch[1]; detected.push(`Платформа: ${fields.platform}`) }

  return {
    fields,
    detected,
    hasUsefulData: Object.keys(fields).length > 0,
  }
}

async function recognizePdfPages(pdf) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('rus+eng+spa')
  try {
    const texts = []
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 3); pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const viewport = page.getViewport({ scale: 2.5 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
      texts.push((await worker.recognize(canvas)).data.text)
    }
    return texts.join(' ')
  } finally {
    await worker.terminate()
  }
}

export async function scanTicketPdf(file) {
  const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = workerModule.default

  const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
  const metadata = await pdf.getMetadata()
  const fallbackYear = getPdfCreationYear(metadata.info?.CreationDate)
  const pageTexts = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    pageTexts.push(content.items.map((item) => item.str).join(' '))
  }
  const text = pageTexts.join(' ')
  const textResult = parseTicketText(text, { fallbackYear })
  if (hasEnoughTicketData(textResult.fields)) return textResult

  // A PDF can expose a non-empty but unusable text layer: glyph order may be
  // scrambled or its encoding may be incomplete. Fall back to a rendered OCR
  // pass in that case, not only when the extracted string is empty.
  const ocrResult = parseTicketText(await recognizePdfPages(pdf), { fallbackYear })
  if (hasEnoughTicketData(ocrResult.fields) || !textResult.hasUsefulData) return ocrResult
  return textResult
}
