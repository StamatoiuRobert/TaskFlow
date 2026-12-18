import { registerUser } from "@/api/userApis";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

    return (
        <form onSubmit={handleSubmit}>
            <Input type="text" autoComplete="name" value={fullname} onChange={e => SetFullname(e.target.value)} required />
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            {error && <p className="text-destructive">{error}</p>}
            <Button type="submit" isDisabled={submitting}>Sign Up</Button>
            <Link to="/sign-in">Already have an account? Sign In!</Link>
        </form>
    );
}