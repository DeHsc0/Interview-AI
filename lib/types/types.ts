import { LucideProps } from "lucide-react"
import { ForwardRefExoticComponent, ReactElement, RefAttributes } from "react"
import { Interview } from "../generated/prisma"
import WebSocket from "ws"

export interface LoginData {
    email : string
    password : string   
}

export enum Role {
    hr, 
    candidate
}

export interface interviewCreation {
    jobRole : string,
    jobDescription ?: string,
    userId : string,
    resume : File
} 

export interface SignupData {
    firstName : string
    lastName : string
    email : string
    password : string
    role : "hr" | "candidate"
    companyName ?: string 
    socialMedia ?: {
        x ?: string
        linkedin ?: string
        github ?: string
    }
    description ?: string
}

export interface StatusStyles {
    bg : "bg-green-200" | "bg-yellow-200" | "bg-gray-200"
    text : "text-green-800" | "text-yellow-800" | "text-gray-800"
    label : "Completed" | "Ongoing" | "Not Started"
    icon : ReactElement
}


export interface Message {
    type : "sound"
    role : Role
    userId : string
    interviewId : string
    data : string
}

export interface WebSocketClient {
    socket : WebSocket
    data : Interview
    pastResponses : {
        ai : string 
        user : string 
        thinking : string
    }[]
}

