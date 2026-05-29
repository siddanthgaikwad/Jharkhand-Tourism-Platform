import React, { useMemo } from "react";
import {
	DndContext,
	closestCenter,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FaGripVertical } from "react-icons/fa";

function SortableRow({ dest, index }) {
	const id = String(dest._id);
	const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
		id,
	});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<li
			ref={setNodeRef}
			style={style}
			className={`flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3 py-2.5 shadow-sm ${
				isDragging ? "z-10 opacity-90 ring-2 ring-emerald-400 ring-offset-2" : ""
			}`}
		>
			<button
				type="button"
				className="shrink-0 cursor-grab touch-none rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 active:cursor-grabbing"
				aria-label={`Drag to reorder ${dest.name}`}
				{...attributes}
				{...listeners}
			>
				<FaGripVertical className="text-lg" />
			</button>
			<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-800">
				{index + 1}
			</span>
			<div className="min-w-0 flex-1">
				<p className="truncate font-semibold text-gray-900">{dest.name}</p>
				<p className="truncate text-xs text-gray-500">{dest.category || "—"}</p>
			</div>
		</li>
	);
}

/**
 * Drag-and-drop list for destinations that are featured on the home page.
 * `onCommit(newOrderedDestinations)` should persist featuredOrder 0..n-1 then refresh data.
 */
export default function FeaturedHomeSequence({ destinations, onCommit, disabled }) {
	const items = useMemo(
		() =>
			[...destinations].sort(
				(a, b) => (a.featuredOrder ?? 0) - (b.featuredOrder ?? 0),
			),
		[destinations],
	);

	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
		useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
	);

	const ids = useMemo(() => items.map((d) => String(d._id)), [items]);

	if (items.length === 0) return null;

	return (
		<div
			className={`rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50/80 to-white p-5 shadow-sm ${
				disabled ? "pointer-events-none opacity-60" : ""
			}`}
		>
			<div className="mb-4">
				<h4 className="font-bold text-gray-900">Homepage featured sequence</h4>
				<p className="text-sm text-gray-600">
					Drag the grip handle to set the order visitors see on the home page (top = first).
				</p>
			</div>
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragEnd={({ active, over }) => {
					if (disabled || !over || active.id === over.id) return;
					const oldIndex = items.findIndex((d) => String(d._id) === active.id);
					const newIndex = items.findIndex((d) => String(d._id) === over.id);
					if (oldIndex < 0 || newIndex < 0) return;
					const next = arrayMove(items, oldIndex, newIndex);
					onCommit(next);
				}}
			>
				<SortableContext items={ids} strategy={verticalListSortingStrategy}>
					<ul className="space-y-2">
						{items.map((d, i) => (
							<SortableRow key={d._id} dest={d} index={i} />
						))}
					</ul>
				</SortableContext>
			</DndContext>
		</div>
	);
}
