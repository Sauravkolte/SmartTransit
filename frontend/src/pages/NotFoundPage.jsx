import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';
import Button from '../components/common/Button';

export const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
        <AlertCircle className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-3xl font-bold text-slate-800">404 - Page Not Found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        The transit page or route you are looking for does not exist or has been moved.
      </p>
      <Button
        variant="primary"
        onClick={() => navigate('/')}
        className="mt-6"
        leftIcon={<Home className="h-4 w-4" />}
      >
        Return Home
      </Button>
    </div>
  );
};

export default NotFoundPage;
