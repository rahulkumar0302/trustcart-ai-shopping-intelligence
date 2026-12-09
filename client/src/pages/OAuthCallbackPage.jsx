import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { fetchCurrentUser, setTokenAndSync } from '../store/slices/authSlice';
import { PanelSkeleton } from '../components/common/Skeletons';

export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get('token');
    if (token) {
      dispatch(setTokenAndSync(token));
      dispatch(fetchCurrentUser()).then(() => navigate('/dashboard', { replace: true }));
    } else {
      navigate('/login', { replace: true });
    }
  }, [params, dispatch, navigate]);

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <PanelSkeleton rows={3} />
    </div>
  );
}
