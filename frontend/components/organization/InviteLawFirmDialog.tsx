"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInviteLawFirmMutation } from "@/repository/tanstack/law-firms.query";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertCircle, UserPlus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const inviteLawFirmSchema = z
  .object({
    lawFirmEmail: z.string().email("Invalid email address"),
    role: z.string().default("member"),
    createNewLawFirm: z.boolean().default(false),
    lawFirmName: z.string().optional(),
    lawFirmAddress: z.string().optional(),
    lawFirmPhone: z.string().optional(),
  })
  .refine(
    (data) => {
      // If creating a new law firm, require name, address, and phone
      if (data.createNewLawFirm) {
        return (
          !!data.lawFirmName && !!data.lawFirmAddress && !!data.lawFirmPhone
        );
      }
      return true;
    },
    {
      message: "Law firm details are required when creating a new law firm",
      path: ["lawFirmName"],
    }
  );

type InviteLawFirmFormData = z.infer<typeof inviteLawFirmSchema>;

interface InviteLawFirmDialogProps {
  organizationId: string;
}

export function InviteLawFirmDialog({
  organizationId,
}: InviteLawFirmDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const inviteMutation = useInviteLawFirmMutation(organizationId);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteLawFirmFormData>({
    resolver: zodResolver(inviteLawFirmSchema),
    defaultValues: {
      role: "member",
      createNewLawFirm: false,
    },
  });

  const createNewLawFirm = watch("createNewLawFirm");

  const onSubmit = async (data: InviteLawFirmFormData) => {
    try {
      setError(null);

      await inviteMutation.mutateAsync({
        lawFirmEmail: data.lawFirmEmail,
        role: data.role,
        lawFirmName: data.createNewLawFirm ? data.lawFirmName : undefined,
        lawFirmAddress: data.createNewLawFirm ? data.lawFirmAddress : undefined,
        lawFirmPhone: data.createNewLawFirm ? data.lawFirmPhone : undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(false);
        reset();
      }, 2000);
    } catch (error) {
      console.error("Failed to invite law firm:", error);
      setError("Failed to send invitation. Please try again.");
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) {
          reset();
          setError(null);
          setSuccess(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <UserPlus className="h-4 w-4" />
          Invite Law Firm
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Invite Law Firm</DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="py-6">
            <Alert className="bg-green-50 border-green-200">
              <AlertCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Success!</AlertTitle>
              <AlertDescription className="text-green-700">
                Invitation sent successfully.
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="lawFirmEmail">Law Firm Email</Label>
              <Input
                id="lawFirmEmail"
                type="email"
                {...register("lawFirmEmail")}
              />
              {errors.lawFirmEmail && (
                <p className="text-sm text-red-500">
                  {errors.lawFirmEmail.message}
                </p>
              )}
              <p className="text-xs text-gray-500">
                {createNewLawFirm
                  ? "Enter the email address for the new law firm"
                  : "Enter the email address of the existing law firm to invite"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input id="role" defaultValue="member" {...register("role")} />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="createNewLawFirm"
                {...register("createNewLawFirm")}
              />
              <Label htmlFor="createNewLawFirm">
                This is a new law firm (not in the system yet)
              </Label>
            </div>

            {createNewLawFirm && (
              <div className="space-y-4 border p-4 rounded-md">
                <div className="space-y-2">
                  <Label htmlFor="lawFirmName">Law Firm Name*</Label>
                  <Input id="lawFirmName" {...register("lawFirmName")} />
                  {errors.lawFirmName && (
                    <p className="text-sm text-red-500">
                      {errors.lawFirmName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lawFirmAddress">Address*</Label>
                  <Input id="lawFirmAddress" {...register("lawFirmAddress")} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lawFirmPhone">Phone Number*</Label>
                  <Input id="lawFirmPhone" {...register("lawFirmPhone")} />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || inviteMutation.isPending}
              >
                {inviteMutation.isPending ? "Sending..." : "Send Invitation"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
