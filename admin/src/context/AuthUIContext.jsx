// src/context/AuthUIContext.jsx
import { createContext, useContext, useState } from "react";

const AuthUIContext = createContext();

export const AuthUIProvider = ({ children }) => {
  const [openEmailVerificationModal, setOpenEmailVerificationModal] =
    useState(false);
  const [pendingEmail, setPendingEmail] = useState(null);

  return (
    <AuthUIContext.Provider
      value={{
        openEmailVerificationModal,
        setOpenEmailVerificationModal,
        pendingEmail,
        setPendingEmail,
      }}
    >
      {children}
    </AuthUIContext.Provider>
  );
};

export const useAuthUI = () => useContext(AuthUIContext);
