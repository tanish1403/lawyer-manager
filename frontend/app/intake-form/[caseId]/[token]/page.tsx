"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";

interface FormField {
  id: string;
  type: string;
  label: string;
  required: boolean;
  options?: string[];
}

export default function IntakeFormPage() {
  const router = useRouter();
  const params = useParams<{ caseId: string; token: string }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [formSchema, setFormSchema] = useState<z.ZodObject<any> | null>(null);

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await fetch(
          `/api/cases/${params.caseId}/verify-intake-token`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: params.token }),
          }
        );

        if (!response.ok) {
          toast.error("Invalid or expired form link");
          router.push("/");
          return;
        }

        const data = await response.json();
        setFormFields(data.template);

        // Dynamically create Zod schema based on template fields
        const schemaObj: Record<string, z.ZodTypeAny> = {};
        data.template.forEach((field: FormField) => {
          let fieldSchema = z.string();
          if (field.required) {
            fieldSchema = fieldSchema.min(1, `${field.label} is required`);
          }
          if (field.type === "email") {
            fieldSchema = fieldSchema.email();
          }
          schemaObj[field.id] = fieldSchema;
        });

        setFormSchema(z.object(schemaObj));
        setIsVerified(true);
      } catch (error) {
        console.error("Error verifying token:", error);
        toast.error("Error verifying form link");
        router.push("/");
      }
    };

    verifyToken();
  }, [params.caseId, params.token, router]);

  const form = useForm({
    resolver: formSchema ? zodResolver(formSchema) : undefined,
  });

  const onSubmit = async (data: Record<string, string>) => {
    try {
      setIsSubmitting(true);
      const response = await fetch(
        `/api/cases/${params.caseId}/submit-intake-form`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: params.token,
            formData: data,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to submit form");
      }

      toast.success("Form submitted successfully");
      router.push("/thank-you");
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Error submitting form");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field: FormField) => {
    switch (field.type) {
      case "text":
        return <Input {...form.register(field.id)} />;
      case "textarea":
        return <Textarea {...form.register(field.id)} />;
      case "select":
        return (
          <Select onValueChange={(value) => form.setValue(field.id, value)}>
            <SelectTrigger>
              <SelectValue
                placeholder={`Select ${field.label.toLowerCase()}`}
              />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "date":
        return <Input type="date" {...form.register(field.id)} />;
      default:
        return <Input {...form.register(field.id)} />;
    }
  };

  if (!isVerified || !formSchema) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div>Verifying form link...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Immigration Case Intake Form</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {formFields.map((field) => (
              <div key={field.id} className="space-y-2">
                <Label>{field.label}</Label>
                {renderField(field)}
                {form.formState.errors[field.id] && (
                  <p className="text-red-500 text-sm">
                    {form.formState.errors[field.id]?.message as string}
                  </p>
                )}
              </div>
            ))}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Intake Form"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
