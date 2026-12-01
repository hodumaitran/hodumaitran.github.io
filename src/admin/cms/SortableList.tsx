import { useEffect, useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "../ui/cn";

export interface SortableListProps<T> {
  items: T[];
  getId: (item: T) => string;
  /** `handle` must be rendered somewhere inside the row: it is the drag/keyboard control. */
  renderItem: (item: T, ctx: { handle: ReactNode; dragging: boolean }) => ReactNode;
  /** Called with the new order after a drop (optimistic: the list already shows it). */
  onReorder: (next: T[]) => void | Promise<void>;
  /** Accessible name of the list */
  label: string;
  getLabel?: (item: T) => string;
}

function Row<T>({ item, id, render, itemLabel }: { item: T; id: string; render: SortableListProps<T>["renderItem"]; itemLabel: string }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      aria-label={`Reorder ${itemLabel}`}
      className="cursor-grab rounded-sm p-1 text-zinc-600 hover:bg-zinc-100 active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <GripVertical aria-hidden className="h-4 w-4" />
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("list-none rounded-md border border-zinc-200 bg-white", isDragging && "relative z-10 shadow-lg")}
    >
      {render(item, { handle, dragging: isDragging })}
    </li>
  );
}

/**
 * Accessible drag-and-drop ordering. Pointer: drag the grip. Keyboard: focus
 * the grip, Space to lift, Arrow keys to move, Space to drop, Esc to cancel
 * (dnd-kit announces each step to screen readers).
 */
export function SortableList<T>({ items, getId, renderItem, onReorder, label, getLabel }: SortableListProps<T>) {
  const [local, setLocal] = useState(items);
  useEffect(() => setLocal(items), [items]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = local.findIndex((i) => getId(i) === active.id);
    const to = local.findIndex((i) => getId(i) === over.id);
    if (from < 0 || to < 0) return;
    const next = arrayMove(local, from, to);
    setLocal(next);
    void Promise.resolve(onReorder(next)).catch(() => setLocal(items)); // roll back on failure
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={local.map(getId)} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} className="m-0 space-y-1.5 p-0">
          {local.map((item) => (
            <Row key={getId(item)} item={item} id={getId(item)} render={renderItem} itemLabel={getLabel ? getLabel(item) : getId(item)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
