"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { EventGatekeepersModal } from "./EventGatekeepersModal";

interface EventGatekeeperButtonProps {
  eventId: string;
  eventTitle: string;
}

export function EventGatekeeperButton({
  eventId,
  eventTitle,
}: EventGatekeeperButtonProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        aria-label={`Portaria de ${eventTitle}`}
      >
        Portaria
      </Button>

      {isOpen && (
        <EventGatekeepersModal
          onClose={() => setIsOpen(false)}
          eventId={eventId}
          eventTitle={eventTitle}
        />
      )}
    </>
  );
}
