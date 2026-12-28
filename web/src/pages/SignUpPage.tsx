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
import { UserRoundPlus } from "lucide-react";
import PasswordField from "@/components/forms/PasswordField";
import FormField from "@/components/forms/FormField";
import ThemeToggle from "@/components/common/ThemeToggle";

type FieldName = "fullname" | "email" | "password" | "confirm_password";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_NAMES: FieldName[] = ["fullname", "email", "password", "confirm_password"];

export default function SignUpPage(){
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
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

        // Client-side checks first. Collect them in a local object: state updates aren't
        // visible until the next render, so `fieldErrors` can't be read back here.
        const problems: FieldErrors = {};
        if (fullname.trim() === "") problems.fullname = "Name must not be empty";
        if (email.trim() === "") problems.email = "Email must not be empty";
        if (password.trim() === "") problems.password = "Password must not be empty";
        if (confirmPassword === "") problems.confirm_password = "Password must be confirmed";
        else if (confirmPassword !== password) problems.confirm_password = "Passwords don't match";
        setFieldErrors(problems);
        if (Object.keys(problems).length > 0) return;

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
    return (
        <Card className="w-full shadow-xl bg-background">
            <CardHeader className="items-center text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-md border bg-background text-primary">
                    <UserRoundPlus className="size-6" />
                </div>
                <CardTitle className="text-2xl">Create your account</CardTitle>
                <CardDescription>Join TaskFlow - task management has never been easier</CardDescription>
            </CardHeader>
            <CardContent>
                <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                    <FormField
                        label="Name"
                        type="text"
                        autoComplete="name"
                        placeholder="John Doe"
                        value={fullname}
                        error={fieldErrors.fullname}
                        onChange={e => {setFullname(e.target.value); clearFieldError("fullname")}}
                        required 
                    />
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
                        autoComplete="new-password"
                        placeholder="****"
                        value={password}
                        error={fieldErrors.password}
                        onChange={e => {setPassword(e.target.value); clearFieldError("password")}}
                        required
                    />
                    <PasswordField
                        label="Confirm Password"
                        autoComplete="new-password"
                        placeholder="****"
                        value={confirmPassword}
                        error={fieldErrors.confirm_password}
                        onChange={e => {setConfirmPassword(e.target.value); clearFieldError("confirm_password")}}
                        required
                    />
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" isDisabled={submitting}>
                        <UserRoundPlus /> Sign up!
                    </Button>
                </form>
            </CardContent>
            <CardFooter>
                Already have an account?
                <Link to="/sign-in" className="text-link hover:text-link-focused underline-offset-4 hover:underline focus-visible:text-link-focused">Sign in today!</Link>
                <ThemeToggle className="ml-auto" />
            </CardFooter>
        </Card>
    );
}