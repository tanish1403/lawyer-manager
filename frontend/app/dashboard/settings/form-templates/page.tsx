"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DropResult } from "react-beautiful-dnd";

interface FormField {
  id: string;
  type: string;
  label: string;
  required: boolean;
  options?: string[];
}

export default function FormTemplateBuilder() {
  const [fields, setFields] = useState<FormField[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Immigration");
  const [isSaving, setIsSaving] = useState(false);

  const addField = (type: string) => {
    setFields([
      ...fields,
      {
        id: crypto.randomUUID(),
        type,
        label: `New ${type} field`,
        required: false,
      },
    ]);
  };

  const updateField = (id: string, updates: Partial<FormField>) => {
    setFields(
      fields.map((field) =>
        field.id === id ? { ...field, ...updates } : field
      )
    );
  };

  const removeField = (id: string) => {
    setFields(fields.filter((field) => field.id !== id));
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(fields);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setFields(items);
  };

  const handleSave = async () => {
    if (!name) {
      toast.error("Please enter a template name");
      return;
    }

    if (fields.length === 0) {
      toast.error("Please add at least one field");
      return;
    }

    try {
      setIsSaving(true);
      const response = await fetch("/api/form-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          fields,
          category,
        }),
      });

      if (!response.ok) throw new Error("Failed to save template");

      toast.success("Template saved successfully");
      setName("");
      setDescription("");
      setFields([]);
    } catch {
      toast.error("Error saving template");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="p-6">
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <Label htmlFor="name">Template Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter template name"
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Enter category"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter template description"
                rows={3}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => addField("text")}>
                Add Text Field
              </Button>
              <Button variant="outline" onClick={() => addField("textarea")}>
                Add Text Area
              </Button>
              <Button variant="outline" onClick={() => addField("select")}>
                Add Dropdown
              </Button>
              <Button variant="outline" onClick={() => addField("date")}>
                Add Date Field
              </Button>
            </div>

            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable
                droppableId="fields"
                isDropDisabled={false}
                isCombineEnabled={false}
                ignoreContainerClipping={true}
              >
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="space-y-3"
                  >
                    {fields.map((field, index) => (
                      <Draggable
                        key={field.id}
                        draggableId={field.id}
                        index={index}
                      >
                        {(provided) => (
                          <Card
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center gap-4">
                                <div className="flex-1">
                                  <Input
                                    value={field.label}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        label: e.target.value,
                                      })
                                    }
                                    placeholder="Field Label"
                                  />
                                </div>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => removeField(field.id)}
                                >
                                  Remove
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleSave}
        className="w-full"
        disabled={isSaving}
        size="lg"
      >
        {isSaving ? "Saving..." : "Save Template"}
      </Button>
    </div>
  );
}
