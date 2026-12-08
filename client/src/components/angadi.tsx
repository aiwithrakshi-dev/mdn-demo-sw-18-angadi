/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {Link} from 'react-router-dom';
import {Store,ArrowUpRight,MessageCircle,Check,Clock,Truck,Package,X} from 'lucide-react';
import type {ButtonHTMLAttributes} from 'react';
import {APP_NAME,CREDIT} from '../../../shared/credits';
export function Logo({small=false}:{small?:boolean}){return <Link to="/" className={`brand ${small?'brand-small':''}`} aria-label={`${APP_NAME} home`}><span className="brand-mark"><Store strokeWidth={1.7}/></span><span className="wordmark">angadi<span className="kannada">ಅಂಗಡಿ</span></span></Link>}
export function Button({variant='primary',className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'secondary'|'ghost'}){return <button {...props} className={`ag-button ${variant} ${className}`}/>}
export function Credit({shop=false}:{shop?:boolean}){return <div className="credit">{shop?'Shop powered by Angadi · ':''}Design & developed by <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">mydesignnexus{!shop?' — https://www.mydesignnexus.in/':''}</a>{!shop&&<a className="credit-contact" href={CREDIT.contact.link} target="_blank" rel="noopener noreferrer">WhatsApp Contact: {CREDIT.contact.whatsapp}</a>}</div>}
export function WhatsAppButton(){return <a href={CREDIT.contact.link} target="_blank" rel="noopener noreferrer" className="floating-contact" aria-label="Chat with mydesignnexus on WhatsApp"><MessageCircle strokeWidth={1.5}/></a>}
export function StatusPill({status}:{status:string}){const s=status?.toLowerCase()||'new';const Icon=['confirmed','paid','delivered'].includes(s)?Check:s==='shipped'?Truck:s==='packed'?Package:['cancelled','rto','returned'].includes(s)?X:Clock;return <span className={`status-pill status-${s}`}><Icon size={14}/>{s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())}</span>}
export function ExternalArrow(){return <ArrowUpRight size={16}/>}
