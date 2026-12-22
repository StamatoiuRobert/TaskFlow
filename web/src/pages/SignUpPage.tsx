import { registerUser } from "@/api/userApis";
import { errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import FormField from "@/components/forms/FormField";

type FieldName = "fullname" | "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_NAMES: FieldName[] = ["fullname", "email", "password"];

export default function SignUpPage(){
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullname, setFullname] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    function clearFieldError(field: FieldName) {
        setFieldErrors(prev => ({ ...prev, [field]: undefined }));
    }

    async function handleSubmit(e: React.SubmitEvent){
        e.preventDefault();
        setError(null);
        setFieldErrors({});
        setSubmitting(true);
        try{
            await registerUser({
                password: password,
                email: email,
                fullName: fullname
            });
            navigate('/');
        } catch (err){
            const validationErrors = getValidationErrors(err);
            if (validationErrors) {
                const { fields, other } = mapValidationErrors(validationErrors, FIELD_NAMES);
                setFieldErrors(fields);
                if (other.length > 0) setError(other.join(" "));
            } else {
                setError(errorMessage(err));
            }
        } finally {
            setSubmitting(false);
        }
    }
    function form(){
        return (
            <form onSubmit={handleSubmit} className="flex flex-col gap-1">
                <FormField
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email adress..."
                    value={email}
                    onChange={e => { setEmail(e.target.value); clearFieldError("email"); }}
                    error={fieldErrors.email}
                    required />
                <FormField
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your username..."
                    value={fullname}
                    onChange={e => { setFullname(e.target.value); clearFieldError("fullname"); }}
                    error={fieldErrors.fullname}
                    required />
                <FormField
                    type="password"
                    placeholder="Create a strong password..."
                    value={password}
                    onChange={e => { setPassword(e.target.value); clearFieldError("password"); }}
                    error={fieldErrors.password}
                    required />
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" isDisabled={submitting}>Sign Up</Button>
            </form>
        )
    }

    return (
        <Card className="w-full shadow-xl">
            <CardHeader>
                <CardTitle>Sign Up Form</CardTitle>
                <CardDescription>Create a TaskFlow account!</CardDescription>
            </CardHeader>
            <CardContent>
                {form()}
            </CardContent>
            <CardFooter>
                Already have an account?
                <Link to="/sign-in" className="text-blue-500 hover:text-blue-700 underline hover:underline cursor-pointer">
                    Sign in today!
                </Link>
            </CardFooter>
        </Card>
    );
}