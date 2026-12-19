import { registerUser } from "@/api/userApis";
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

export default function SignUpPage(){
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullname, SetFullname] = useState('');
    const [error, SetError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: React.SubmitEvent){
        e.preventDefault();
        SetError(null);
        setSubmitting(true);
        try{
            await registerUser({
                password: password,
                email: email,
                fullName: fullname
            });
            navigate('/');
        } catch (err){
            SetError(err instanceof Error ? err.message : String(err))
        } finally {
            setSubmitting(false);
        }
    }
    function form(){
        return (
            <form onSubmit={handleSubmit}>
                <Input type="text" placeholder="Enter your name..." autoComplete="name" value={fullname} onChange={e => SetFullname(e.target.value)} required />
                <Input type="email" placeholder="Enter your email..." value={email} onChange={e => setEmail(e.target.value)} required />
                <Input type="password" placeholder="Create a string password..." value={password} onChange={e => setPassword(e.target.value)} required />
                {error && <p className="text-destructive">{error}</p>}
                <Button type="submit" isDisabled={submitting}>Sign Up</Button>
            </form>
        )
    }

    return (
        <main className="flex justify-center items-center">
            <Card className="max-w-md">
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