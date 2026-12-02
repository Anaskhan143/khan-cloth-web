export type MeasurementKey =
  | 'length'
  | 'chest'
  | 'waist'
  | 'shoulder'
  | 'sleeve'
  | 'collar'
  | 'shalwarLength'
  | 'bottom'

export type MeasurementField = {
  key: MeasurementKey
  label: string
  hint: string
}

export const measurementFields: MeasurementField[] = [
  { key: 'length', label: 'Kameez / top length', hint: 'Shoulder top (near collar) down to where it should end' },
  { key: 'chest', label: 'Chest', hint: 'All the way round the fullest part of the chest' },
  { key: 'waist', label: 'Waist / belly', hint: 'All the way round, at the belly' },
  { key: 'shoulder', label: 'Shoulder', hint: 'Edge of one shoulder to the other, across the back' },
  { key: 'sleeve', label: 'Sleeve', hint: 'Shoulder edge down to the wrist' },
  { key: 'collar', label: 'Collar / neck', hint: 'Round the neck, keep one finger of space' },
  { key: 'shalwarLength', label: 'Shalwar / trouser length', hint: 'Waist down to the ankle' },
  { key: 'bottom', label: 'Paincha (bottom opening)', hint: 'Width of the trouser opening at the ankle' },
]

export type GarmentOption = {
  id: string
  label: string
  note: string
  fields: MeasurementKey[]
}

const all: MeasurementKey[] = measurementFields.map((f) => f.key)

export const garmentOptions: GarmentOption[] = [
  { id: 'shalwar-kameez', label: 'Shalwar kameez', note: 'Classic suit', fields: all },
  { id: 'kurta-pajama', label: 'Kurta pajama', note: 'Kurta with straight trouser', fields: all },
  {
    id: 'waistcoat',
    label: 'Waistcoat',
    note: 'Over a kameez',
    fields: ['length', 'chest', 'waist', 'shoulder'],
  },
  {
    id: 'coat',
    label: 'Coat / prince coat',
    note: 'Winter & weddings',
    fields: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar'],
  },
]

export const sizingOptions = [
  {
    id: 'visit',
    label: 'I will visit the shop',
    note: 'We take your measurements in F-8 Markaz',
  },
  {
    id: 'sample',
    label: 'I will send a suit that fits me',
    note: 'We copy its size exactly — the easiest option',
  },
  {
    id: 'enter',
    label: 'I will type my measurements',
    note: 'Fill the boxes below in inches',
  },
] as const

export type SizingId = (typeof sizingOptions)[number]['id']

export const measuringTips = [
  'Use a soft tape and measure in inches.',
  'Easiest: lay a kameez that fits you well flat on a table and measure it.',
  'Keep the tape snug, not tight.',
  'Not sure? Leave a box empty — we will ask on WhatsApp.',
]
