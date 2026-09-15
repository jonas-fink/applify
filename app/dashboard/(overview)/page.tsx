import { fetchProjects } from '@/app/lib/data';
import { auth } from '@/auth';
import React from 'react';

const page = async () => {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);
    return <div></div>;
};

export default page;
