/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {describe,it,expect} from 'vitest';
import {variantLabel,itemQuantity,itemTotalPaise} from './order-display';
describe('order snapshot display',()=>{
 it('renders structured variant options as readable text',()=>{expect(variantLabel({colour:'Forest green',size:'M'})).toBe('colour: Forest green · size: M');expect(variantLabel(null)).toBe('Standard')});
 it('uses checkout qty and integer-paise price snapshots',()=>{const item={qty:2,pricePaise:149900};expect(itemQuantity(item)).toBe(2);expect(itemTotalPaise(item)).toBe(299800)});
 it('preserves explicit line totals and legacy quantity fields',()=>{expect(itemTotalPaise({quantity:3,price_paise:100,total:250})).toBe(250);expect(itemQuantity({qty:-1})).toBe(1)});
});
