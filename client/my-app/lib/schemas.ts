import { z } from "zod"

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const signupSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    firstPhoneNumber: z.string().min(11, "Student phone number must be at least 11 digits"),
    parentPhoneNumber: z.string().min(11, "Parent WhatsApp number must be at least 11 digits"),
    username: z.string().min(3, "Username must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    role: z.enum(['student', 'teacher', 'admin']),
    orgName: z.string().min(3, "Organization name must be at least 3 characters").optional().or(z.literal("")),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
})

export type SignupFormValues = z.infer<typeof signupSchema>
