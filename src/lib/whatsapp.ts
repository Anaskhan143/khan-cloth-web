import { shop } from '../data/shop'

export function whatsappUrl(message: string) {
  const text = encodeURIComponent(message.trim())
  return `https://wa.me/${shop.whatsapp}?text=${text}`
}

export function fabricOrderMessage(
  fabricName: string,
  pricePerMeter: number,
  colorName?: string,
  meters?: number,
) {
  const colorLine = colorName ? `• Colour: ${colorName}\n` : ''
  const metersLine = meters
    ? `• Meters: ${meters} (approx. Rs ${(meters * pricePerMeter).toLocaleString('en-PK')})`
    : '• Meters: (e.g. 3.5 – 4 for shalwar kameez)'
  return `Assalam o Alaikum Khan Cloth!

I want to order fabric:
• Fabric: ${fabricName}
${colorLine}• Price shown: Rs ${pricePerMeter.toLocaleString('en-PK')}/meter (please confirm)
${metersLine}
• City / Address:

Free delivery all over Pakistan.`
}

export function garmentOrderMessage(
  name: string,
  category: string,
  price: number,
  colorName?: string,
) {
  const colorLine = colorName ? `• Colour: ${colorName}\n` : ''
  return `Assalam o Alaikum Khan Cloth!

I want to order a stitched piece:
• Piece: ${name}
• Type: ${category}
${colorLine}• Price shown: Rs ${price.toLocaleString('en-PK')} per piece (please confirm)
• Size: I will visit the shop / share my measurements
• City / Address:

Free delivery all over Pakistan.`
}

export function generalOrderMessage() {
  return `Assalam o Alaikum Khan Cloth!

I want to order fabric / ask about availability.
• Fabric:
• Colour:
• Meters:
• City: `
}

export type StitchingOrder = {
  garment: string
  cloth: string
  sizing: string
  measurements: Array<{ label: string; value: string }>
  notes: string
  name: string
  city: string
}

export function stitchingOrderMessage(order: StitchingOrder) {
  const lines = [
    'Assalam o Alaikum Khan Cloth!',
    '',
    'I want stitching (silai):',
    `• Stitch: ${order.garment}`,
    `• Cloth: ${order.cloth}`,
    `• Size: ${order.sizing}`,
  ]
  const filled = order.measurements.filter((m) => m.value.trim())
  if (filled.length) {
    lines.push('', 'Measurements (inches):')
    filled.forEach((m) => lines.push(`• ${m.label}: ${m.value.trim()}`))
  }
  if (order.notes.trim()) lines.push('', `Style notes: ${order.notes.trim()}`)
  lines.push('')
  if (order.name.trim()) lines.push(`Name: ${order.name.trim()}`)
  lines.push(`City: ${order.city.trim() || '(please add)'}`)
  lines.push('', 'Please confirm the price and ready date.')
  return lines.join('\n')
}
