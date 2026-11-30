"use client"

import { Button } from "@/components/ui/button";
import { Check, CircleCheckBig, Clock, Loader2, LoaderPinwheelIcon, Plus, Upload } from "lucide-react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@/components/ui/dialog"
  import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card"
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form";
import { z } from "zod"
import { createInterview } from "@/lib/types/zod";
import { Textarea } from "./ui/textarea";
import { FormEventHandler, useEffect, useState } from "react";
import Link from "next/link";
import { toast, Toaster } from "sonner"
import axios from "axios";
import { useAuth } from "@clerk/nextjs";
import { Interview, Status } from "@/lib/generated/prisma";
import { SidebarTrigger } from "./ui/sidebar";
import { StatusStyles } from "@/lib/types/types";


export  function HrDashboard () {

    const { userId } = useAuth()  

    const [ loading  , setLoading ] = useState<boolean>(false)
    const [ openDialog , setOpenDialog ] = useState<boolean>(false)

    const [ interviewData , setInterviewData] = useState<Interview[]>()

    const statusStyles : Record<Status , StatusStyles> = {
        completed: {
          bg: "bg-green-200",
          text: "text-green-800",
          label: "Completed",
          icon: <CircleCheckBig className="text-green-800 size-4" />
        },
        ongoing: {
          bg: "bg-yellow-200",
          text: "text-yellow-800",
          label: "Ongoing",
          icon: <Loader2 className="text-yellow-800 size-4 animate-spin" />
        },
        notStarted: {
          bg: "bg-gray-200",
          text: "text-gray-800",
          label: "Not Started",
          icon: <Clock className="text-gray-800 size-4" />
        }
      }

    const getInterviews = async () => {
        try {
            const response = await axios.get("/api/interview")
            if (response.status === 200) {
                setInterviewData((response.data as any).data)
            }
        } catch {
            toast("Failed to load interviews")
        }
    }

    useEffect(() => {
        getInterviews()
    } , [])

    const form = useForm<z.infer<typeof createInterview >>({
        resolver : zodResolver(createInterview),
        defaultValues : {
            jobRole : "",
            jobDescription : "",
            resume : undefined
        }
    })

    if( !userId )return 

    const handleSubmit = async (data : z.infer<typeof createInterview>) => { 

        setLoading(true)

        if( !data.jobRole || !data.resume || !userId){ 
            toast("Missing Values")
            return
        }

        const formData = new FormData()

        formData.append("resume" , data.resume)
        formData.append("jobDescription" , data.jobDescription || "")
        formData.append("jobRole" , data.jobRole)
        formData.append("userId" , userId)            

        try{
            const response = await axios.post("/api/interview" , formData)

            if(response){
                setLoading(false)
                setOpenDialog(false)
                form.reset()
                toast("Interview created successfully")
                await getInterviews()
            }
           
            if(response.status === 400){
                return toast((response.data as any).message)
            }

        }
        catch(e : any){
            return toast(e.response.data.message)
        }

    } 

    return (
        <div>
            <div className="bg-[#151515] p-8 flex flex-col justify-between rounded-lg" >
                <SidebarTrigger />
                <div>
                    <Toaster theme="dark" />
                    <div className="mt-3 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold">Dashboard</h1>
                            <p className="text-[16px] text-[#A1A1AA]">Manage your Interviews and candidates.</p>
                        </div>
                        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                                    <DialogTrigger asChild>
                                        <Button className="items-center flex " size={"lg"}>
                                            <Plus></Plus>
                                            Create Interviews
                                        </Button>
                                    </DialogTrigger>

                                    <DialogContent className="bg-[#111111]">
                                        { loading ? <div className="absolute w-full h-full flex justify-center items-center backdrop-blur-sm">
                                            <Loader2 className="animate-spin size-12"/>
                                        </div> : undefined}
                                        <DialogHeader>
                                            <DialogTitle>Create New Interview</DialogTitle>
                                            <DialogDescription>
                                            Set up an interview for a candidate. You'll get a link to share with them.
                                            </DialogDescription>
                                        </DialogHeader>
                                    <Form {...form}>
                                        <form onSubmit={form.handleSubmit(handleSubmit)}>
                                        <FormField  control={form.control}
                                        name="jobRole"
                                        render={({field}) => {
                                            return (
                                                <FormItem className="mt-3 space-y-2">
                                                    <FormLabel className="">
                                                        Job Role
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input required placeholder="Frontend Developer" {...field} />
                                                    </FormControl>
                                                    <FormMessage/>
                                                </FormItem>
                                            )
                                        }}>                                 
                                        </FormField>
                                        <FormField  control={form.control}
                                        name="jobDescription"
                                        render={({field})  => {
                                            return (
                                                <FormItem className="mt-3 space-y-2">
                                                    <FormLabel className="">
                                                        Additional Description ( Optional )
                                                    </FormLabel>
                                                    <FormControl>
                                                    <Textarea {...field} placeholder="Add any specific details about the position or interview "/> 
                                                    </FormControl>
                                                    <FormMessage/>
                                                </FormItem>
                                            )
                                        }}>                                 
                                        </FormField>
                                        <FormField  control={form.control}
                                        name="resume"
                                        render={({field : {onChange , value , ...field}})  => {
                                            return (
                                                <FormItem className="mt-3 space-y-2">
                                                    <FormLabel className="">
                                                        Upload Candidate CV
                                                    </FormLabel>
                                                    <FormControl>
                                                        <div className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center gap-2">
                                                            <Upload className="h-10 w-10 text-muted-foreground" />
                                                            <p className="text-sm text-muted-foreground">
                                                            Drag & drop your file here or click to browse
                                                            </p>
                                                            <Input
                                                                required
                                                                type="file"
                                                                id="cv-upload"
                                                                className="mt-2"
                                                                accept=".pdf"
                                                                onChange={(e) => {
                                                                    onChange(e.target.files?.[0]);
                                                                }}
                                                            />                                                 
                                                        </div>
                                                        </FormControl>
                                                    <FormMessage/>
                                                </FormItem>
                                            )
                                        }}>                                 
                                        </FormField>
                                        <div className="space-x-4 justify-end flex mt-4">
                                        <DialogClose asChild>
                                            <Button variant={"secondary"} >Cancel</Button>
                                        </DialogClose>
                                            <Button type="submit">Create</Button>
                                        </div>
                                        </form>
                                    </Form>
                                    </DialogContent>
                        
                        </Dialog>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-2">
                {interviewData?.map((interview) => {
                    const style = statusStyles[interview.Status]
                    return (
                        <Card key={interview.id}>
                            <CardHeader className="flex justify-between items-center">
                                <CardTitle className="font-semibold text-lg">
                                    {interview.jobRole}
                                </CardTitle>
                                <div className={`rounded-xl flex items-center space-x-1 ${style.bg} p-1`}>
                                    {style.icon}
                                    <h1 className={`${style.text} text-sm`}>{style.label}</h1>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <p className="text-sm text-[#A1A1AA] line-clamp-2">
                                    {interview.resumeSummary}
                                </p>
                                <p className="text-sm">
                                    Resume Score: <span className="font-semibold">{interview.resumeScore}/100</span>
                                </p>
                            </CardContent>
                            <CardFooter>
                                <Button asChild size={"sm"}>
                                    <Link href={`/interview?id=${interview.id}`}>
                                        {interview.Status === "notStarted" ? "Start Interview" : "Join Interview"}
                                    </Link>
                                </Button>
                            </CardFooter>
                        </Card>
                    )
                })}
            </div>
        </div>
    )


}