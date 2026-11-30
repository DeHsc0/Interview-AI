"use client"

import React, { useEffect, useRef, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Mic, MicOff, Monitor, MonitorUp, Video, VideoOff } from 'lucide-react'
import ReactPlayer from "react-player"
import { useSearchParams } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { Message } from '@/lib/types/types'

export default  function Interview(){

  const searchParams = useSearchParams()

  const id = searchParams.get('id')

  const {user} = useUser()

  const [mic , setMic] = useState<boolean>(false)
  const [video , setVideo] = useState<boolean>(false)
  const [screenShare , setScreenShare] = useState<boolean>(false)
  const [micStream , setMicStream] = useState<MediaStream | undefined>()
  const [videoStream , setVideoStream] = useState<MediaStream | undefined>()
  const socketRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const receivedAudioRef = useRef<HTMLAudioElement>(null) 
  const [receivedAudio , setReceivedAudio] = useState<string | undefined>(undefined)

  useEffect(() => {

    if( !id || !user )return

    if(socketRef.current && socketRef.current.readyState === WebSocket.OPEN )return

    const wss = new WebSocket(`ws://localhost:3001?id=${id}&userId=${user.id}`)

    if(!wss)return

    socketRef.current = wss

    wss.onopen = () => {
      console.log("connected Successfully")      
    } 

    wss.onmessage = async (e) => {

      const data : {type : string , data : any} = JSON.parse(e.data)

      console.log(data)

      if(data.type === "aiVoice"){

        const binary = atob(data.data);
        const len = binary.length;
        const buffer = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          buffer[i] = binary.charCodeAt(i);
        }
  
        const blob = new Blob([buffer], { type: 'audio/wav' }); 
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.play();
      
        return 
      }


    }

  } , [id , user?.id ])

  const handleMicAccess = async () => {
    if (mic) {
      micStream?.getTracks().forEach((track) => track.stop())
      recorderRef.current?.stop()
      audioContextRef.current?.close()
      setMic(false)
      setMicStream(undefined)
    } else {
      try {
        if(!user)return
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        setMicStream(stream)
        setMic(true)

  
        const audioContext = new AudioContext()
        const source = audioContext.createMediaStreamSource(stream)
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 512
  
        source.connect(analyser)
  
        const dataArray = new Uint8Array(analyser.frequencyBinCount)
        analyserRef.current = analyser
        audioContextRef.current = audioContext
  
        const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" })
        recorderRef.current = recorder
  
        recorder.ondataavailable = async (e) => {
          if (socketRef.current?.readyState === WebSocket.OPEN) {

            const base64Audio = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => resolve((reader.result as string).split(",")[1])
              reader.onerror = reject
              reader.readAsDataURL(e.data)
            })

            socketRef.current.send(JSON.stringify({
              type : "sound",
              role : "candidate",
              userId : user.id,
              interviewId : id as string,
              data : base64Audio
            }))         

          }
        };
  
       
        const detectSpeech = () => {
          analyser.getByteFrequencyData(dataArray)
          const volume = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length
  
          if (volume > 10) {
            if (recorder.state !== "recording") {
              console.log("User started talking...")
              recorder.start()
            }
  
            if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current)
  
            silenceTimeoutRef.current = setTimeout(() => {
              if (recorder.state === "recording") {
                console.log("User stopped talking. Sending audio...")
                recorder.stop()
              }
            }, 1500)
          }
  
          requestAnimationFrame(detectSpeech);
        };
  
        detectSpeech();
      } catch (e) {
        console.error("Mic access failed", e);
      }
    }
  };
  const handleVideoAccess = async () => {

    if(video){
      micStream?.getTracks().forEach(track => track.stop())
      setVideo(false)
      setVideoStream(undefined)
    } else {
      
      try {
  
        const stream = await navigator.mediaDevices.getUserMedia({video : true })    
        
        setVideoStream(stream)

        setVideo(true)
  
      }
      catch(e){
        console.error(e)
      }
    }
  }
  return (
    <Card className="relative m-2 w-[calc(100vw-1rem)] h-[calc(100vh-1rem)] overflow-hidden">
      
      <div className="absolute inset-0 flex items-center justify-center -translate-y-24">
        <div
      className="
        w-64 h-64 rounded-full
        bg-gradient-to-br from-blue-500 via-pink-500 to-cyan-400
        bg-[length:300%_300%]
        animate-[drift_4s_ease-in-out_infinite]
        hover:scale-110
        transition-transform duration-300
      "
         />
      </div>
      <div className='fixed bg-[#171717] border-2 rounded-xl space-x-3 bottom-20 left-1/2 transform -translate-x-1/2 p-3 flex flex-row'>
       <Button onClick={handleMicAccess} size={"lg"} variant={mic ? "outline" : "destructive"}>
        {
          mic ?
          <Mic className='size-5'/> : <MicOff className='size-5' />
        }
        </Button>
        <Button onClick={handleVideoAccess} size={"lg"} variant={video ? "outline" : "destructive"}>
          {video ? <Video className='size-5' /> : <VideoOff className='size-5'/> }
        </Button>
        <Button size={"lg"} onClick={() => setScreenShare(!screenShare)} variant={screenShare ? "outline" : "destructive"}>
          {
            screenShare ? <Monitor className='size-5'/> : <MonitorUp className='size-5'/>
          }
        </Button>
      </div>
      <div>
        { videoStream && <ReactPlayer playing url={videoStream}  width={"400px"} height={"400px"}/>}
      </div>
    </Card>
  )
}

