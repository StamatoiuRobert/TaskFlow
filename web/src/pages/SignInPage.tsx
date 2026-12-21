import { loginUser } from "@/api/userApis";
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

type FieldName = "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_NAMES: FieldName[] = ["email", "password"];

export default function SignInPage(){
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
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
            await loginUser({ email, password });
            navigate('/');
        } catch(err) {
            const validationErrors = getValidationErrors(err);
            if (validationErrors) {
                const { fields, other } = mapValidationErrors(validationErrors, FIELD_NAMES);
                setFieldErrors(fields);
                if (other.length > 0) setError(other.join(" "));
            } else {
                // e.g. 401 "Invalid email or password"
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
                    {fieldErrors.email && (
                        <p className="text-xs text-destructive/80 font-medium">
                            {fieldErrors.email}
                        </p>
                    )}
                    <Input
                        type="email"
                        placeholder="Enter your email..."
                        autoComplete="email"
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
                        placeholder="Enter your password..."
                        autoComplete="current-password"
                        value={password}
                        onChange={e => { setPassword(e.target.value); clearFieldError("password"); }}
                        aria-invalid={!!fieldErrors.password}
                        required
                    />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" isDisabled={submitting}>Sign In</Button>
            </form>
        )
    }

    return (
        <main className="flex justify-center items-center">
            <Card className="min-w-sm max-w-lg">
                <CardHeader>
                    <CardTitle>Sign In</CardTitle>
                    <CardDescription>Welcome back to TaskFlow!</CardDescription>
                </CardHeader>
                <CardContent>{form()}</CardContent>
                <CardFooter>
                    No account?
                    <Link to="/sign-up" className="text-blue-500 hover:text-blue-700 underline hover:underline cursor-pointer">
                        Sign up today!
                    </Link>
                </CardFooter>
            </Card>
        </main>
    );
}
