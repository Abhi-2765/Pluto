import type { ImageSource } from 'expo-image';

import type { CategoryIconName } from '@/types/finance';

const PNG_DINING = require('../../assets/icons/categories/exp-dining.png');
const PNG_GROCERIES = require('../../assets/icons/categories/exp-groceries.png');
const PNG_DELIVERY = require('../../assets/icons/categories/exp-food-delivery.png');
const PNG_DRINKS = require('../../assets/icons/categories/exp-drinks.png');
const PNG_SNACKS = require('../../assets/icons/categories/exp-snacks.png');
const PNG_CAB = require('../../assets/icons/categories/exp-cab.png');
const PNG_TRANSIT = require('../../assets/icons/categories/exp-transit.png');
const PNG_BIKE = require('../../assets/icons/categories/exp-bike.png');
const PNG_FUEL = require('../../assets/icons/categories/exp-fuel.png');
const PNG_FLIGHT = require('../../assets/icons/categories/exp-flight.png');
const PNG_SERVICE = require('../../assets/icons/categories/exp-service.png');
const PNG_RENT = require('../../assets/icons/categories/exp-rent.png');
const PNG_REPAIRS = require('../../assets/icons/categories/exp-repairs.png');
const PNG_ELECTRICITY = require('../../assets/icons/categories/exp-electricity.png');
const PNG_WATER = require('../../assets/icons/categories/exp-water.png');
const PNG_GAS = require('../../assets/icons/categories/exp-gas.png');
const PNG_MOBILE = require('../../assets/icons/categories/exp-mobile.png');
const PNG_SUBS = require('../../assets/icons/categories/exp-subscriptions.png');
const PNG_SHOPPING = require('../../assets/icons/categories/exp-shopping.png');
const PNG_APPAREL = require('../../assets/icons/categories/exp-apparel.png');
const PNG_ACCESSORIES = require('../../assets/icons/categories/exp-accessories.png');
const PNG_COSMETICS = require('../../assets/icons/categories/exp-cosmetics.png');
const PNG_GADGETS = require('../../assets/icons/categories/exp-gadgets.png');
const PNG_PHARMACY = require('../../assets/icons/categories/exp-pharmacy.png');
const PNG_DOCTOR = require('../../assets/icons/categories/exp-doctor.png');
const PNG_MOVIES = require('../../assets/icons/categories/exp-movies.png');
const PNG_GAMING = require('../../assets/icons/categories/exp-gaming.png');
const PNG_EVENTS = require('../../assets/icons/categories/exp-events.png');
const PNG_SPORTS = require('../../assets/icons/categories/exp-sports.png');
const PNG_BOOKS = require('../../assets/icons/categories/exp-books.png');
const PNG_TUITION = require('../../assets/icons/categories/exp-tuition.png');
const PNG_HOTEL = require('../../assets/icons/categories/exp-hotel.png');
const PNG_LUGGAGE = require('../../assets/icons/categories/exp-luggage.png');
const PNG_GIFTS = require('../../assets/icons/categories/exp-gifts.png');
const PNG_PETS = require('../../assets/icons/categories/exp-pets.png');
const PNG_INSURANCE = require('../../assets/icons/categories/exp-insurance.png');
const PNG_TAXES = require('../../assets/icons/categories/exp-taxes.png');

const PNG_INC_SALARY = require('../../assets/icons/categories/inc-salary.png');
const PNG_INC_BONUS = require('../../assets/icons/categories/inc-bonus.png');
const PNG_INC_DIVIDEND = require('../../assets/icons/categories/inc-dividend.png');
const PNG_INC_INTEREST = require('../../assets/icons/categories/inc-interest.png');
const PNG_INC_GIFTS = require('../../assets/icons/categories/inc-gifts.png');

const PNG_TRF_BANK = require('../../assets/icons/categories/trf-bank.png');
const PNG_TRF_CARD = require('../../assets/icons/categories/trf-card-pay.png');
const PNG_TRF_SELF = require('../../assets/icons/categories/trf-self.png');
const PNG_LND_LENT = require('../../assets/icons/categories/lnd-lent.png');

const PNG_INV_MF = require('../../assets/icons/categories/inv-mf.png');
const PNG_INV_STOCKS = require('../../assets/icons/categories/inv-stocks.png');
const PNG_INV_ETF = require('../../assets/icons/categories/inv-etf.png');
const PNG_INV_GOLD = require('../../assets/icons/categories/inv-gold.png');
const PNG_INV_SILVER = require('../../assets/icons/categories/inv-silver.png');
const PNG_INV_FD = require('../../assets/icons/categories/inv-fd.png');

export const CATEGORY_PNG_ICONS: Record<string, ImageSource> = {
  'exp-dining': PNG_DINING,
  'preset-exp-food': PNG_DINING,
  'exp-groceries': PNG_GROCERIES,
  'preset-exp-groceries': PNG_GROCERIES,
  'exp-food-delivery': PNG_DELIVERY,
  'preset-exp-delivery': PNG_DELIVERY,
  'exp-drinks': PNG_DRINKS,
  'preset-exp-coffee': PNG_DRINKS,
  'exp-snacks': PNG_SNACKS,
  'preset-exp-snacks': PNG_SNACKS,
  'exp-cab': PNG_CAB,
  'preset-exp-cab': PNG_CAB,
  'exp-transit': PNG_TRANSIT,
  'preset-exp-metro': PNG_TRANSIT,
  'exp-bike': PNG_BIKE,
  'preset-exp-bike': PNG_BIKE,
  'exp-fuel': PNG_FUEL,
  'preset-exp-fuel': PNG_FUEL,
  'exp-flight': PNG_FLIGHT,
  'preset-exp-flight': PNG_FLIGHT,
  'exp-service': PNG_SERVICE,
  'preset-exp-service': PNG_SERVICE,
  'exp-rent': PNG_RENT,
  'preset-exp-rent': PNG_RENT,
  'exp-repairs': PNG_REPAIRS,
  'preset-exp-maint': PNG_REPAIRS,
  'exp-electricity': PNG_ELECTRICITY,
  'preset-exp-elec': PNG_ELECTRICITY,
  'exp-water': PNG_WATER,
  'preset-exp-water': PNG_WATER,
  'exp-gas': PNG_GAS,
  'preset-exp-gas': PNG_GAS,
  'exp-mobile': PNG_MOBILE,
  'preset-exp-mobile': PNG_MOBILE,
  'exp-subscriptions': PNG_SUBS,
  'preset-exp-subs': PNG_SUBS,
  'exp-shopping': PNG_SHOPPING,
  'preset-exp-shopping': PNG_SHOPPING,
  'exp-apparel': PNG_APPAREL,
  'preset-exp-clothes': PNG_APPAREL,
  'exp-accessories': PNG_ACCESSORIES,
  'preset-exp-watch': PNG_ACCESSORIES,
  'exp-cosmetics': PNG_COSMETICS,
  'preset-exp-beauty': PNG_COSMETICS,
  'exp-gadgets': PNG_GADGETS,
  'preset-exp-tech': PNG_GADGETS,
  'exp-pharmacy': PNG_PHARMACY,
  'preset-exp-meds': PNG_PHARMACY,
  'exp-doctor': PNG_DOCTOR,
  'preset-exp-doctor': PNG_DOCTOR,
  'exp-movies': PNG_MOVIES,
  'preset-exp-movies': PNG_MOVIES,
  'exp-gaming': PNG_GAMING,
  'preset-exp-gaming': PNG_GAMING,
  'exp-events': PNG_EVENTS,
  'preset-exp-events': PNG_EVENTS,
  'exp-sports': PNG_SPORTS,
  'preset-exp-sports': PNG_SPORTS,
  'exp-books': PNG_BOOKS,
  'preset-exp-books': PNG_BOOKS,
  'exp-tuition': PNG_TUITION,
  'preset-exp-courses': PNG_TUITION,
  'exp-hotel': PNG_HOTEL,
  'preset-exp-hotel': PNG_HOTEL,
  'exp-luggage': PNG_LUGGAGE,
  'preset-exp-luggage': PNG_LUGGAGE,
  'exp-gifts': PNG_GIFTS,
  'preset-exp-gifts': PNG_GIFTS,
  'exp-pets': PNG_PETS,
  'preset-exp-pets': PNG_PETS,
  'exp-insurance': PNG_INSURANCE,
  'preset-exp-insurance': PNG_INSURANCE,
  'exp-taxes': PNG_TAXES,
  'preset-exp-fees': PNG_TAXES,
  'inc-salary': PNG_INC_SALARY,
  'preset-inc-salary': PNG_INC_SALARY,
  'inc-bonus': PNG_INC_BONUS,
  'preset-inc-bonus': PNG_INC_BONUS,
  'inc-dividend': PNG_INC_DIVIDEND,
  'preset-inc-dividends': PNG_INC_DIVIDEND,
  'inc-interest': PNG_INC_INTEREST,
  'preset-inc-interest': PNG_INC_INTEREST,
  'inc-gifts': PNG_INC_GIFTS,
  'preset-inc-gift': PNG_INC_GIFTS,
  'trf-bank': PNG_TRF_BANK,
  'preset-trf-bank': PNG_TRF_BANK,
  'trf-card-pay': PNG_TRF_CARD,
  'preset-trf-card': PNG_TRF_CARD,
  'trf-self': PNG_TRF_SELF,
  'preset-trf-self': PNG_TRF_SELF,
  'lnd-lent': PNG_LND_LENT,
  'preset-lnd-split': PNG_LND_LENT,
  'inv-mf': PNG_INV_MF,
  'preset-inv-mf': PNG_INV_MF,
  'inv-stocks': PNG_INV_STOCKS,
  'preset-inv-stocks': PNG_INV_STOCKS,
  'inv-etf': PNG_INV_ETF,
  'preset-inv-etf': PNG_INV_ETF,
  'inv-gold': PNG_INV_GOLD,
  'preset-inv-gold': PNG_INV_GOLD,
  'inv-silver': PNG_INV_SILVER,
  'preset-inv-silver': PNG_INV_SILVER,
  'inv-fd': PNG_INV_FD,
  'preset-inv-fd': PNG_INV_FD,
};

export const ICON_NAME_PNG_FALLBACK: Partial<Record<CategoryIconName, ImageSource>> = {
  utensils: PNG_DINING,
  'shopping-cart': PNG_GROCERIES,
  'delivery-box': PNG_DELIVERY,
  'cup-soda': PNG_DRINKS,
  cookie: PNG_SNACKS,
  'car-taxi-front': PNG_CAB,
  'train-front': PNG_TRANSIT,
  motorbike: PNG_BIKE,
  fuel: PNG_FUEL,
  plane: PNG_FLIGHT,
  wrench: PNG_SERVICE,
  home: PNG_RENT,
  hammer: PNG_REPAIRS,
  zap: PNG_ELECTRICITY,
  droplets: PNG_WATER,
  flame: PNG_GAS,
  smartphone: PNG_MOBILE,
  repeat: PNG_SUBS,
  'shopping-bag': PNG_SHOPPING,
  shirt: PNG_APPAREL,
  watch: PNG_ACCESSORIES,
  sparkles: PNG_COSMETICS,
  laptop: PNG_GADGETS,
  pill: PNG_PHARMACY,
  stethoscope: PNG_DOCTOR,
  film: PNG_MOVIES,
  'gamepad-2': PNG_GAMING,
  ticket: PNG_EVENTS,
  trophy: PNG_SPORTS,
  'book-open': PNG_BOOKS,
  'graduation-cap': PNG_TUITION,
  'bed-double': PNG_HOTEL,
  luggage: PNG_LUGGAGE,
  gift: PNG_GIFTS,
  'paw-print': PNG_PETS,
  'shield-check': PNG_INSURANCE,
  receipt: PNG_TAXES,
  briefcase: PNG_INC_SALARY,
  crown: PNG_INC_BONUS,
  'trending-up': PNG_INC_DIVIDEND,
  coins: PNG_INC_INTEREST,
  'banknote-arrow-up': PNG_INC_GIFTS,
  landmark: PNG_TRF_BANK,
  'credit-card': PNG_TRF_CARD,
  'arrow-left-right': PNG_TRF_SELF,
  split: PNG_LND_LENT,
  'mutual-funds': PNG_INV_MF,
  candlestick: PNG_INV_STOCKS,
  layers: PNG_INV_ETF,
  'gold-bar': PNG_INV_GOLD,
  'silver-coin': PNG_INV_SILVER,
  'lock-keyhole': PNG_INV_FD,
};
