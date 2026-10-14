import {getI18n} from '@/lib/i18n/server';
import {KofiSupportCard} from './kofi-support-card';
/** Public alias: external Ko-fi only; legacy PayPal Checkout stays excluded. */
export async function SupportCheckout(){const {locale}=await getI18n();return <KofiSupportCard locale={locale}/>;}
