// stores/useAuthModalStore.js

import { act } from 'react';
import { create } from 'zustand';

export const useAuthModalStore = create((set) => ({
    activeModal: null, // null, login, register
    openModal: (modalType) => {
        set((state) => {
            if (state.activeModal !== modalType) {
                return { activeModal: modalType };
            }
            return state;
        });
    },
    closeModal: () => {
        set({ activeModal: null });
    },
}));