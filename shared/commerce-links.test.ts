/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {describe,expect,it} from 'vitest';
import {rebaseBuyerWhatsAppUrl} from './commerce-links';
describe('buyer WhatsApp public origin',()=>{
 it('preserves complete order text while replacing a development origin',()=>{const token='a'.repeat(64);const text=`Order AN-1\nSilk saree × 1: ₹1,299\nDelivery ₹60\nCOD fee ₹30\nTotal ₹1,389\nOrder link: http://localhost:3000/o/${token}`;const out=new URL(rebaseBuyerWhatsAppUrl('https://wa.me/919000000001?text='+encodeURIComponent(text),'https://shop.example',token));expect(out.pathname).toBe('/919000000001');expect(out.searchParams.get('text')).toBe(text.replace('http://localhost:3000','https://shop.example'));});
 it('does not redirect a non-WhatsApp URL',()=>expect(rebaseBuyerWhatsAppUrl('https://example.com/a','https://shop.example','x')).toBe('https://example.com/a'));
 it('rejects unsafe site origins',()=>expect(()=>rebaseBuyerWhatsAppUrl('https://wa.me/1?text=order','javascript:alert(1)','x')).toThrow('Invalid order-link origin'));
});
