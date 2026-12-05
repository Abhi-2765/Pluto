import type { CategoryIconName } from '@/types/finance';

/**
 * Exact Unicode glyph codepoints extracted from
 * `@flaticon/flaticon-uicons/css/regular/rounded.css` (`FlaticonRR` font).
 */
export const FLATICON_GLYPHS: Record<CategoryIconName, string> = {
  // Custom & special categories
  'delivery-box': '\ufe4f', // truck-utensils
  'toll-gate': '\ufb5e', // road-barrier
  'lab-flask': '\uf69b', // flask
  'hanger-iron': '\uf45d', // clothes-hanger
  'tax-doc': '\uf665', // file-invoice-dollar
  'upi-bolt': '\uf26c', // bolt
  'gold-pledge': '\uf494', // coins
  candlestick: '\uf39f', // chart-candlestick
  'gold-bar': '\uf6ee', // gem
  'silver-coin': '\uf493', // coin
  'ppf-shield': '\ufbdb', // shield-check
  'sukanya-sprout': '\ufa95', // plant-seed-invest
  'mutual-funds': '\uf87c', // layers

  // Expense - Food & Drink
  utensils: '\ufa97', // plate-utensils
  'shopping-cart': '\ufbfc', // shopping-cart
  cookie: '\uf4da', // cookie
  'cup-soda': '\uf989', // mug-hot-alt
  'utensils-crossed': '\ufea8', // utensils

  // Expense - Transport
  'car-taxi-front': '\ufd63', // taxi
  'train-front': '\ufde5', // train
  motorbike: '\uf97b', // motorcycle
  fuel: '\uf6e5', // gas-pump-alt
  'circle-parking': '\uf9fd', // parking-circle
  plane: '\ufa8a', // plane-alt
  wrench: '\uff25', // wrench-simple

  // Expense - Housing
  home: '\uf7b8', // home
  hammer: '\uf74c', // hammer
  building: '\uf303', // building
  sofa: '\uf4e2', // couch
  'mop-sparkles': '\uf2f3', // broom

  // Expense - Utilities & Bills & Subscriptions
  zap: '\uf26c', // bolt
  droplets: '\ufb0a', // raindrops
  flame: '\uf696', // flame
  wifi: '\uff08', // wifi
  smartphone: '\uf952', // mobile-notch
  repeat: '\uf1c4', // arrows-repeat

  // Expense - Shopping
  'shopping-bag': '\ufbf7', // shopping-bag
  shirt: '\ufbf0', // shirt
  watch: '\ufee5', // watch
  sparkles: '\ufc84', // sparkles
  laptop: '\uf86f', // laptop
  'pencil-ruler': '\ufa27', // pencil-ruler

  // Expense - Health & Personal Care
  pill: '\uf357', // capsules
  stethoscope: '\ufcf4', // stethoscope
  dumbbell: '\uf5ad', // dumbbell-weightlifting
  scissors: '\ufba2', // scissors

  // Expense - Entertainment & Education
  film: '\uf67a', // film
  'gamepad-2': '\uf6df', // gamepad
  ticket: '\ufd9d', // ticket
  trophy: '\ufe39', // trophy
  compass: '\uf4bd', // compass-alt
  'book-open': '\uf280', // book-open-cover
  'graduation-cap': '\uf70f', // graduation-cap
  award: '\uf1df', // award
  printer: '\ufad6', // print

  // Expense - Travel & Family & Social
  'bed-double': '\uf22b', // bed-alt
  stamp: '\ufa02', // passport
  camera: '\uf348', // camera
  luggage: '\ufd11', // suitcase-alt
  'tree-palm': '\ufe66', // umbrella-beach
  gift: '\uf6f5', // gift
  'paw-print': '\ufa0f', // paw
  baby: '\uf1e4', // baby
  'house-heart': '\uf63f', // family
  'party-popper': '\ufa01', // party-horn
  'hand-heart': '\uf75a', // hand-holding-heart

  // Expense - Insurance, Fees, Misc
  'shield-check': '\ufbdb', // shield-check
  receipt: '\ufb16', // receipt
  'octagon-alert': '\ufe33', // triangle-warning
  scale: '\uf1fb', // balance-scale-left
  package: '\uf2b3', // box-open
  'search-x': '\ufbb6', // search-alt
  'circle-dot': '\uf42c', // circle

  // Income
  briefcase: '\uf2e9', // briefcase
  clock: '\uf45a', // clock
  'code-xml': '\uf86b', // laptop-code
  'scroll-text': '\ufbae', // scroll
  'badge-percent': '\uf1ee', // badge-percent
  store: '\ufbf5', // shop
  crown: '\uf4f9', // crown
  coins: '\uf494', // coins
  'pie-chart': '\uf3ad', // chart-pie
  percent: '\ufa44', // percentage
  'trending-up': '\uf3a5', // chart-line-up
  'key-round': '\uf847', // key
  armchair: '\uf396', // chair
  'heart-handshake': '\uf779', // handshake
  clover: '\uf47d', // clover-alt
  'rotate-ccw': '\ufb68', // rotate-left
  'banknote-arrow-up': '\ufb81', // sack-dollar
  tag: '\ufd51', // tags
  'circle-plus': '\uf11a', // add

  // Transfer
  landmark: '\uf20a', // bank
  wallet: '\ufedc', // wallet
  'credit-card': '\uf4ee', // credit-card
  'banknote-arrow-down': '\uf961', // money-bill-wave
  banknote: '\uf966', // money-check
  globe: '\uf705', // globe
  'arrow-left-right': '\uf5ea', // exchange
  vault: '\ufeb1', // vault
  'sliders-horizontal': '\ufbd1', // settings-sliders
  flag: '\uf695', // flag

  // Lending & Borrowing
  'arrow-up-right': '\uf1b4', // arrow-up-right
  'arrow-down-left': '\uf18a', // arrow-down-left
  split: '\uf482', // code-branch
  'user-round': '\ufea0', // user
  'house-arrow-right': '\uf7ce', // house-building
  'car-front': '\uf358', // car-alt
  'book-check': '\uf274', // book-alt
  'briefcase-business': '\uf2e8', // briefcase-blank
  gauge: '\ufd47', // tachometer-alt-fastest
  'credit-card-plus': '\uf4ec', // credit-card-buyer
  'shield-plus': '\ufbe2', // shield-plus
  'calendar-check-2': '\uf324', // calendar-check
  'percent-circle': '\ufa44', // percentage
  'circle-check': '\ufbdb', // shield-check
  'file-x': '\uf428', // circle-x

  // Investments
  rocket: '\ufb63', // rocket-lunch
  'bar-chart-3': '\uf3a2', // chart-histogram
  activity: '\ufae3', // pulse
  bitcoin: '\uf254', // bitcoin-sign
  lightbulb: '\uf304', // bulb
  'users-round': '\ufea6', // users
  layers: '\uf87c', // layers
  'calendar-sync': '\uf1c4', // arrows-repeat
  'shield-half': '\ufbe8', // shield
  droplet: '\ufb0a', // raindrops
  wheat: '\ufefc', // wheat
  'lock-keyhole': '\uf8d5', // lock
  'piggy-bank': '\ufa7f', // piggy-bank
  'file-badge': '\ufbae', // scroll
  'building-2': '\uf303', // building
  umbrella: '\ufe67', // umbrella
  'mail-check': '\uf5da', // envelope-open-dollar
  'map-pin': '\uf8f2', // map-marker-home
  'building-complex': '\uf42f', // city
  palette: '\uf9ed', // palette
  'life-buoy': '\uf89f', // life-ring
};
