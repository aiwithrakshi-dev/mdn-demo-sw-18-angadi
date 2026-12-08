/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {lazy,Suspense,useEffect} from 'react';
import {BrowserRouter,Routes,Route,useLocation} from 'react-router-dom';
import {Toaster} from 'sonner';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';
const Auth=lazy(()=>import('./pages/Auth'));
const Storefront=lazy(()=>import('./pages/Storefront'));
const BuyerOrder=lazy(()=>import('./pages/BuyerOrder'));
const SellerApp=lazy(()=>import('./pages/SellerApp'));
const Info=lazy(()=>import('./pages/Info'));
function ScrollReset(){const{pathname}=useLocation();useEffect(()=>{window.scrollTo(0,0)},[pathname]);return null}
export default function App(){return <ErrorBoundary><BrowserRouter><ScrollReset/><Suspense fallback={<div className="loading-state">Opening Angadi…</div>}><Routes><Route path="/" element={<Home/>}/>{['/login','/signup','/forgot-password','/reset-password/:token','/invite/:token'].map(path=><Route key={path} path={path} element={<Auth/>}/>)}{['/s/:slug','/s/:slug/p/:product','/s/:slug/c/:collection','/s/:slug/cart','/s/:slug/checkout','/s/:slug/policies'].map(path=><Route key={path} path={path} element={<Storefront/>}/>)}<Route path="/o/:token" element={<BuyerOrder/>}/><Route path="/app/*" element={<SellerApp/>}/><Route path="/admin/*" element={<SellerApp/>}/>{['/guides','/privacy','/terms'].map(path=><Route key={path} path={path} element={<Info/>}/>)}<Route path="*" element={<Info/>}/></Routes></Suspense><Toaster position="top-center" richColors/></BrowserRouter></ErrorBoundary>}
