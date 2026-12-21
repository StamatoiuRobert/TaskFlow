import { registerUser } from "@/api/userApis";
import { errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
                <div className="flex flex-col gap-0.5">
                    {fieldErrors.fullname && (
                        <p className="text-xs text-destructive/80 font-medium">
                            {fieldErrors.fullname}
                        </p>
                    )}
                    <Input
                        type="text"
                        placeholder="Enter your name..."
                        autoComplete="name"
                        value={fullname}
                        onChange={e => { setFullname(e.target.value); clearFieldError("fullname"); }}
                        aria-invalid={!!fieldErrors.fullname}
                        required
                    />
                </div>
                <div className="flex flex-col gap-0.5">
                    {fieldErrors.email && (
                        <p className="text-xs text-destructive/80 font-medium">
                            {fieldErrors.email}
                        </p>
                    )}
                    <Input
                        type="email"
                        placeholder="Enter your email..."
                        value={email}
                        onChange={e => { setEmail(e.target.value); clearFieldError("email"); }}
                        aria-invalid={!!fieldErrors.email}
                        required
                    />
                </div>
                <div className="flex flex-col gap-0.5">
                    {fieldErrors.password && (
                        <p className="text-xs text-destructive/80 font-medium">
                            {fieldErrors.password}
                        </p>
                    )}
                    <Input
                        type="password"
                        placeholder="Create a strong password..."
                        value={password}
                        onChange={e => { setPassword(e.target.value); clearFieldError("password"); }}
                        aria-invalid={!!fieldErrors.password}
                        required
                    />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" isDisabled={submitting}>Sign Up</Button>
            </form>
        )
    }

    return (
        <main className="flex justify-center items-center min-h-full">
            <Card className="min-w-3xl max-w-3xl min-h-full">
                <CardHeader>
                    <CardTitle>Sign Up Form</CardTitle>
                    <CardDescription>Create a TaskFlow account!</CardDescription>
                </CardHeader>
                <CardContent>{form()}</CardContent>
                <CardFooter>
                    Already have an account?
                    <Link to="/sign-in" className="text-blue-500 hover:text-blue-700 underline hover:underline cursor-pointer">
                        Sign in today!
                    </Link>
                </CardFooter>
            </Card>
        </main>
    );
}