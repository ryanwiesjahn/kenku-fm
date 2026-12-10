import React, { useState } from "react";

import {
  closestCenter,
  DndContext,
  DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/**
 * Reorder by dragging with the pointer. Keyboard dragging is left out on
 * purpose: its Space and Enter would start a drag from the play buttons
 * inside each item.
 */
export function SortableList({
  ids,
  layout,
  onMove,
  renderOverlay,
  children,
}: {
  ids: string[];
  layout: "grid" | "list";
  onMove: (active: string, over: string) => void;
  renderOverlay: (id: string) => React.ReactNode;
  children: React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );
  const [dragId, setDragId] = useState<string | null>(null);

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onMove(active.id, over.id);
    setDragId(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setDragId(active.id)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragId(null)}
    >
      <SortableContext
        items={ids}
        strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
      <DragOverlay>{dragId ? renderOverlay(dragId) : null}</DragOverlay>
    </DndContext>
  );
}

export function SortableEntry({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        // The overlay carries the item while it's dragged; leave its place
        opacity: isDragging ? 0.3 : 1,
      }}
    >
      {children}
    </div>
  );
}
