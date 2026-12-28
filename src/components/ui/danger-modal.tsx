"use client";

import { useId } from "react";
import { Modal } from "./modal";
import { Button } from "./button";

interface DangerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
}

export function DangerModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  isLoading = false,
}: DangerModalProps) {
  const descriptionId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      role="alertdialog"
      aria-describedby={descriptionId}
    >
      <p id={descriptionId} className="text-muted">
        {description}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={onClose} disabled={isLoading}>
          {cancelText}
        </Button>
        <Button variant="danger" className="flex-1" onClick={onConfirm} loading={isLoading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
