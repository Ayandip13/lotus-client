import React from 'react';
import { EditMyProfileModal } from '../../partners/components/EditMyProfileModal';

interface EditPartnerPhoneModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditPartnerPhoneModal: React.FC<EditPartnerPhoneModalProps> = ({ isOpen, onClose }) => {
  return <EditMyProfileModal isOpen={isOpen} onClose={onClose} />;
};
