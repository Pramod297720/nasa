import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useProfileVerification } from '@/hooks/useProfileVerification';

export const useCheckProfileComplete = (user) => {
  const navigate = useNavigate();
  const { isProfileComplete, missingFields } = useProfileVerification(user);

  const checkProfileComplete = (redirectPath = '/profile') => {
    if (!isProfileComplete) {
      const missingFieldsText = missingFields.join(' and ');
      toast.error(`Please complete your profile (${missingFieldsText} is required) to continue.`, {
        autoClose: 5000,
      });
      navigate(redirectPath, {
        state: { showProfileCompletion: true }
      });
      return false;
    }
    return true;
  };

  return { checkProfileComplete, isProfileComplete };
};

// Higher Order Component for route protection
export const withProfileCheck = (Component) => {
  return (props) => {
    const { checkProfileComplete } = useCheckProfileComplete();

    // You can add additional logic here if needed

    return <Component {...props} checkProfileComplete={checkProfileComplete} />;
  };
};
