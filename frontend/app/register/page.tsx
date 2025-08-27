"use client";

import { authClient } from "@/lib/auth-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import PublicRoute from "@/components/PublicRoute";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

const convertImageToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

const registerSchema = z
  .object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    image: z.any().optional().nullable(),
    designation: z.string().default("lawyer"),
    barNumber: z.string().min(1, "Bar number is required"),
    licenseState: z.string().min(1, "License state is required"),
    yearsOfExperience: z
      .number()
      .nonnegative("Years of experience cannot be negative")
      .max(70, "Please enter a valid years of experience"),
    lawFirmName: z.string(),
    lawFirmAddress: z.string(),
    lawFirmPhoneNumber: z
      .string()
      .refine(
        (val) =>
          !val ||
          /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/.test(val),
        "Please enter a valid phone number (e.g., 555-123-4567)"
      ),
    lawFirmEmail: z.string().email("Invalid email address"),
  })
  .superRefine((data, ctx) => {
    if (!data.lawFirmName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Law firm name is required",
        path: ["lawFirmName"],
      });
    }
    if (!data.lawFirmAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Law firm address is required",
        path: ["lawFirmAddress"],
      });
    }
    if (!data.lawFirmPhoneNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Law firm phone number is required",
        path: ["lawFirmPhoneNumber"],
      });
    }
    if (!data.lawFirmEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Law firm email is required",
        path: ["lawFirmEmail"],
      });
    }
  });

// Array of US states for the dropdown
const US_STATES = [
  { name: "Alabama", abbreviation: "AL" },
  { name: "Alaska", abbreviation: "AK" },
  { name: "Arizona", abbreviation: "AZ" },
  { name: "Arkansas", abbreviation: "AR" },
  { name: "California", abbreviation: "CA" },
  { name: "Colorado", abbreviation: "CO" },
  { name: "Connecticut", abbreviation: "CT" },
  { name: "Delaware", abbreviation: "DE" },
  { name: "Florida", abbreviation: "FL" },
  { name: "Georgia", abbreviation: "GA" },
  { name: "Hawaii", abbreviation: "HI" },
  { name: "Idaho", abbreviation: "ID" },
  { name: "Illinois", abbreviation: "IL" },
  { name: "Indiana", abbreviation: "IN" },
  { name: "Iowa", abbreviation: "IA" },
  { name: "Kansas", abbreviation: "KS" },
  { name: "Kentucky", abbreviation: "KY" },
  { name: "Louisiana", abbreviation: "LA" },
  { name: "Maine", abbreviation: "ME" },
  { name: "Maryland", abbreviation: "MD" },
  { name: "Massachusetts", abbreviation: "MA" },
  { name: "Michigan", abbreviation: "MI" },
  { name: "Minnesota", abbreviation: "MN" },
  { name: "Mississippi", abbreviation: "MS" },
  { name: "Missouri", abbreviation: "MO" },
  { name: "Montana", abbreviation: "MT" },
  { name: "Nebraska", abbreviation: "NE" },
  { name: "Nevada", abbreviation: "NV" },
  { name: "New Hampshire", abbreviation: "NH" },
  { name: "New Jersey", abbreviation: "NJ" },
  { name: "New Mexico", abbreviation: "NM" },
  { name: "New York", abbreviation: "NY" },
  { name: "North Carolina", abbreviation: "NC" },
  { name: "North Dakota", abbreviation: "ND" },
  { name: "Ohio", abbreviation: "OH" },
  { name: "Oklahoma", abbreviation: "OK" },
  { name: "Oregon", abbreviation: "OR" },
  { name: "Pennsylvania", abbreviation: "PA" },
  { name: "Rhode Island", abbreviation: "RI" },
  { name: "South Carolina", abbreviation: "SC" },
  { name: "South Dakota", abbreviation: "SD" },
  { name: "Tennessee", abbreviation: "TN" },
  { name: "Texas", abbreviation: "TX" },
  { name: "Utah", abbreviation: "UT" },
  { name: "Vermont", abbreviation: "VT" },
  { name: "Virginia", abbreviation: "VA" },
  { name: "Washington", abbreviation: "WA" },
  { name: "West Virginia", abbreviation: "WV" },
  { name: "Wisconsin", abbreviation: "WI" },
  { name: "Wyoming", abbreviation: "WY" },
  { name: "District of Columbia", abbreviation: "DC" },
];

type RegisterFormData = z.infer<typeof registerSchema>;

export default function SignUp() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      image: null,
      designation: "lawyer",
      yearsOfExperience: 0,
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    console.log("Form submission started", data);
    try {
      const { error } = await authClient.signUp.email(
        {
          ...data,
          image: data.image
            ? await convertImageToBase64(data.image)
            : undefined,
          name: `${data.firstName} ${data.lastName}`,
        },
        {
          onRequest: () => {
            setIsLoading(true);
          },
          onSuccess: async () => {
            router.push("/dashboard");
          },
          onError: (ctx) => {
            setIsLoading(false);
            console.error(ctx.error.message);
          },
        }
      );
      console.log(data, error);
    } catch (err) {
      console.error("Registration error:", err);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <PublicRoute>
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
              Create Lawyer Account
            </h2>
            <p className="mt-2 text-center text-sm text-gray-600">
              Fields marked with <span className="text-red-500">*</span> are
              required
            </p>
          </div>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            {/* Personal Information */}
            <div>
              <label
                htmlFor="firstName"
                className="block text-sm font-medium text-gray-700"
              >
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                id="firstName"
                type="text"
                {...register("firstName")}
                className="w-full p-2 border rounded"
              />
              {errors.firstName && (
                <p className="text-red-500 text-sm">
                  {errors.firstName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="lastName"
                className="block text-sm font-medium text-gray-700"
              >
                Last Name
              </label>
              <input
                id="lastName"
                type="text"
                {...register("lastName")}
                className="w-full p-2 border rounded"
              />
              {errors.lastName && (
                <p className="text-red-500 text-sm">
                  {errors.lastName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                {...register("email")}
                className="w-full p-2 border rounded"
              />
              {errors.email && (
                <p className="text-red-500 text-sm">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <input
                id="password"
                type="password"
                {...register("password")}
                className="w-full p-2 border rounded"
              />
              {errors.password && (
                <p className="text-red-500 text-sm">
                  {errors.password.message}
                </p>
              )}
              <ul className="text-xs text-gray-500 mt-1 list-disc pl-5">
                <li>At least 8 characters</li>
              </ul>
            </div>

            <div>
              <label
                htmlFor="designation"
                className="block text-sm font-medium text-gray-700"
              >
                Designation
              </label>
              <select
                id="designation"
                {...register("designation")}
                className="w-full p-2 border rounded"
                defaultValue="lawyer"
              >
                <option value="lawyer">Lawyer</option>
                <option value="paralegal">Paralegal</option>
                <option value="staff">Staff</option>
              </select>
              {errors.designation && (
                <p className="text-red-500 text-sm">
                  {errors.designation.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="image"
                className="block text-sm font-medium text-gray-700"
              >
                Profile Image
              </label>
              <input
                id="image"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && !file.type.startsWith("image/")) {
                    alert("Please upload an image file");
                    return;
                  }
                  setValue("image", file || null);
                }}
                className="w-full"
              />
            </div>

            {/* Lawyer-specific Information */}
            <div>
              <label
                htmlFor="barNumber"
                className="block text-sm font-medium text-gray-700"
              >
                Bar Number <span className="text-red-500">*</span>
              </label>
              <input
                id="barNumber"
                type="text"
                {...register("barNumber")}
                className="w-full p-2 border rounded"
              />
              {errors.barNumber && (
                <p className="text-red-500 text-sm">
                  {errors.barNumber.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="licenseState"
                className="block text-sm font-medium text-gray-700"
              >
                License State <span className="text-red-500">*</span>
              </label>
              <select
                id="licenseState"
                {...register("licenseState")}
                className="w-full p-2 border rounded"
              >
                <option value="">Select a state</option>
                {[...US_STATES]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((state) => (
                    <option key={state.abbreviation} value={state.abbreviation}>
                      {state.name}
                    </option>
                  ))}
              </select>
              {errors.licenseState && (
                <p className="text-red-500 text-sm">
                  {errors.licenseState.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="yearsOfExperience"
                className="block text-sm font-medium text-gray-700"
              >
                Years of Experience
              </label>
              <input
                id="yearsOfExperience"
                type="number"
                min="0"
                max="70"
                {...register("yearsOfExperience", { valueAsNumber: true })}
                className="w-full p-2 border rounded"
              />
              {errors.yearsOfExperience && (
                <p className="text-red-500 text-sm">
                  {errors.yearsOfExperience.message}
                </p>
              )}
            </div>

            {/* Law Firm Section */}
            <div className="mt-6 border-t pt-4">
              <h3 className="text-lg font-medium mb-2">Create a Law Firm</h3>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="lawFirmName"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Law Firm Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lawFirmName"
                    type="text"
                    {...register("lawFirmName")}
                    className="w-full p-2 border rounded"
                  />
                  {errors.lawFirmName && (
                    <p className="text-red-500 text-sm">
                      {errors.lawFirmName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="lawFirmAddress"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Law Firm Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lawFirmAddress"
                    type="text"
                    {...register("lawFirmAddress")}
                    className="w-full p-2 border rounded"
                  />
                  {errors.lawFirmAddress && (
                    <p className="text-red-500 text-sm">
                      {errors.lawFirmAddress.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="lawFirmPhoneNumber"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Law Firm Phone Number{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lawFirmPhoneNumber"
                    type="tel"
                    placeholder="555-123-4567"
                    {...register("lawFirmPhoneNumber")}
                    className="w-full p-2 border rounded"
                  />
                  {errors.lawFirmPhoneNumber && (
                    <p className="text-red-500 text-sm">
                      {errors.lawFirmPhoneNumber.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="lawFirmEmail"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Law Firm Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lawFirmEmail"
                    type="email"
                    {...register("lawFirmEmail")}
                    className="w-full p-2 border rounded"
                  />
                  {errors.lawFirmEmail && (
                    <p className="text-red-500 text-sm">
                      {errors.lawFirmEmail.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            >
              {isSubmitting ? <LoadingSpinner /> : "Sign Up"}
            </button>
          </form>
        </div>
      </div>
    </PublicRoute>
  );
}
