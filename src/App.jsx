import React,{useState,useEffect} from 'react'
import { BrowserRouter as Router, Route, Routes} from 'react-router-dom';
import MainLayout from './layout/MainLayout';
import HomePage from './components/home/HomePage';
import CategoryFullPage from './components/product/CategoryFullPage';
import ProductDetail from './components/product/ProductDetail';
import CartPage from './components/cart/CartPage';
import Wishlist from './components/cart/Wishlist';
import PageSection from './pages/PageSection';
import Login from './pages/Login';
import SignupSection from './pages/Signup';
import Profile from './pages/Profile';
import ProtectedRoute from './components/ui/ProtectedRoute';
import API from './api';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import PersonalizationSection from './pages/PersonalizationSection';
import ShippingPolicySection from './pages/ShippingPolicySection';
import Authenticity from './pages/Authenticity';
import ProductCare from './pages/ProductCare';
import NotFound from './pages/NotFound';
import OrderConfirmation from './components/cart/OrderComfirm';
import ResetPassword from './pages/ResetPassword';
import ForgotPassword from './pages/ForgetPassword';
import OrderDetails from './components/order/OrderDetails';
import ReturnandExchangePolicy from './pages/ReturnandExchangePolicy';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { CART_CODE_CHANGED_EVENT, clearStoredCartCode, getStoredCartCode } from './GenerateCardCode';

const App = () => {
  const [numCartItems, setNumCartItems] = useState(0);
  const [cartCode, setCartCode] = useState(() => getStoredCartCode());

  useEffect(() => {
    const syncCartCode = (event) => {
      const nextCode =
        event?.detail && typeof event.detail.cartCode === 'string'
          ? event.detail.cartCode.trim()
          : getStoredCartCode();
      setCartCode((prev) => (prev === nextCode ? prev : nextCode));
      if (!nextCode) {
        setNumCartItems(0);
      }
    };

    const handleStorage = (event) => {
      if (event.key === 'cart_code' || event.key === null) {
        syncCartCode();
      }
    };

    window.addEventListener(CART_CODE_CHANGED_EVENT, syncCartCode);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CART_CODE_CHANGED_EVENT, syncCartCode);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!cartCode) {
      setNumCartItems(0);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    API.get(`get_cart_status/?cart_code=${encodeURIComponent(cartCode)}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!active) return;
        if (response?.data?.cart_paid) {
          clearStoredCartCode();
          setNumCartItems(0);
          return;
        }
        const count = response?.data?.data?.num_of_items;
        if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
          setNumCartItems(count);
        } else {
          setNumCartItems(0);
        }
      })
      .catch((error) => {
        if (
          !active ||
          error?.name === 'CanceledError' ||
          error?.code === 'ERR_CANCELED'
        ) {
          return;
        }
        if (error?.response?.status !== 404) {
          console.error('Failed to fetch cart status:', error.message);
        }
        setNumCartItems(0);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [cartCode]);
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          
          <Route path='/'  element={<MainLayout NumCartItems={numCartItems}/>}>
          
            <Route index element={<HomePage/>} />
            <Route path="/category/:id" element={<CategoryFullPage />} />
            <Route path="/productDetail/:slug" element={<ProductDetail setNumCartItems={setNumCartItems}/>} />
            <Route path="/cart" element={<CartPage setNumCartItems={setNumCartItems}/>}/>
            <Route path="/wishlist" element={<Wishlist/>}/>
            <Route path="/about" element={<PageSection/>}/>
            <Route path='/privacy' element={<PrivacyPolicy/>}/>
            <Route path='/terms' element={<TermsAndConditions/>}/>
            <Route path='/personalization' element={<PersonalizationSection/>}/>
            <Route path='/shipping-policy' element={<ShippingPolicySection/>}/>
            <Route path='/care' element={<ProductCare/>}/>
            <Route path='/authenticity' element={<Authenticity/>}/>
            <Route path="*" element={<NotFound/>}/>
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmation setNumCartItems={setNumCartItems} />} />
            <Route path='/my-orders' element={<OrderDetails/>} />
            <Route path='/returns-exchange' element={<ReturnandExchangePolicy/>} />


          </Route>
          <Route path="/login" element={<Login/>}/>
          <Route path="/signup" element={<SignupSection/>}/>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
          <Route path="/profile" element={<ProtectedRoute><Profile/></ProtectedRoute>}/>
          
        </Routes>
      </Router>
    </ErrorBoundary>
  )
}

export default App
