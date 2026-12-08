/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {createRoot} from 'react-dom/client';
import App from './App';
import './index.css';
const queryClient=new QueryClient({defaultOptions:{queries:{staleTime:30000,retry:1,refetchOnWindowFocus:false}}});
if(localStorage.getItem('angadi-theme')==='dark')document.documentElement.classList.add('dark');
if(import.meta.env.PROD&&'serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});});
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={queryClient}><App/></QueryClientProvider>);
