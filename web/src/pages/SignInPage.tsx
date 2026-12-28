import { loginUser } from "@/api/userApis";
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
import { LogIn } from "lucide-react";
import PasswordField from "@/components/forms/PasswordField";
import FormField from "@/components/forms/FormField";
import ThemeToggle from "@/components/common/ThemeToggle";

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

        // Client-side checks first. Collect them in a local object: state updates aren't
        // visible until the next render, so `fieldErrors` can't be read back here.
        const missing: FieldErrors = {};
        if (email.trim() === "") missing.email = "Email must not be empty";
        if (password === "") missing.password = "Password must not be empty";
        setFieldErrors(missing);
        if (Object.keys(missing).length > 0) return;

        setSubmitting(true);
        try{
            await loginUser({ email, password });
            navigate('/');
        } catch (err){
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

    return (
        <Card className="w-full shadow-xl bg-background">
            <CardHeader className="items-center text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-md border bg-background text-primary">
                    <LogIn className="size-6" />
                </div>
                <CardTitle className="text-2xl">Welcome back</CardTitle>
                <CardDescription>Sign in to pick up where you left off</CardDescription>
            </CardHeader>
            <CardContent>
                <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                    <FormField
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        error={fieldErrors.email}
                        onChange={e => {setEmail(e.target.value); clearFieldError("email")}}
                        required
                    />
                    <PasswordField
                        label="Password"
                        autoComplete="current-password"
                        placeholder="****"
                        value={password}
                        error={fieldErrors.password}
                        onChange={e => {setPassword(e.target.value); clearFieldError("password")}}
                        required
                    />
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" isDisabled={submitting}>
                        <LogIn /> Sign in
                    </Button>
                </form>
            </CardContent>
            <CardFooter>
                Don't have an account?
                <Link to="/sign-up" className="text-link hover:text-link-focused underline-offset-4 hover:underline focus-visible:text-link-focused">Sign up today!</Link>
                <ThemeToggle className="ml-auto" />
            </CardFooter>
        </Card>
    );
}
