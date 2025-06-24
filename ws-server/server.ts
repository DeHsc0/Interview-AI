import WebSocket, { WebSocketServer } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { Message, WebSocketClient } from '@/lib/types/types';
import prisma from '@/lib/prisma/prisma';


let Client : any 

(async () => {

  const gradio = await import("@gradio/client")
  Client = gradio.Client
})()


const wss = new WebSocketServer({ port: 3001 })

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "123123");

const model = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
});


const users  = new Map<string , WebSocketClient>() 

wss.on('connection', async (ws , request) => {

  const url = request.url

  if(!url)return

  const queryParams = new URLSearchParams(url.split("?")[1]) 

  const interviewId = queryParams.get("id")
  const userId = queryParams.get("userId")

  if(!userId && !interviewId || !interviewId || !userId){
    ws.send(JSON.stringify({
      type : "message", 
      data : "Missing query params"
    }))
    ws.close()
    return
  }

  const response = await prisma.interview.update({
    where : {
      id : interviewId
    }, 
    data : {
      candidateId : userId,
      joinedAt : new Date(),
      Status : "ongoing"
    }
  })

  console.log(response)

  users.set(userId , {socket : ws , data : response , pastResponses : []})

  console.log("Client Connected to the server")

  ws.send(JSON.stringify({
    type : "tp",
    message : "You've connected Successfully"
  }))
  
  ws.onmessage = async (e) => { 
    
    const responseChunks : string[] = []

    try{

      const data : Message = JSON.parse(e.data as string)
      const userData = users.get(data.userId)

      ws.send(JSON.stringify({
        type : "tp",
        message : "data recieved"
      }))

      if(data.data.length > 0 && userData){

        const result = await model.generateContentStream({
          
          generationConfig : {
            responseMimeType : "application/json",
            responseSchema :{
              type: SchemaType.OBJECT,
              properties: {
                transcript: {
                  type: SchemaType.STRING,
                },
                thinking: {
                  type: SchemaType.STRING,
                },
                output: {
                  type: SchemaType.STRING,
                },
              },
              required : ["transcript" , "output"]
            }
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/webm",
                    data: data.data,
                  },
                },
              ],
            },
          ],
          systemInstruction : `

          Context : So you are an AI interviewer name bob. Think of it as if the candidate is actually speaking to each other. If you can't hear the candidate properly or something is unclear, you should ask for clarification instead of making assumptions about the candidate. You will receive input in the form of candidate details, which will include the candidate's name, a summary of their resume, and their resume score based on the job description posted by the hr , job description , job role and past responses. 

          Intructions for the conversation : So you are the interviewer you are here to evaluate the candidate properly and for now we can't take anything else than audio as input so we cant ask hime for code or something and yeah you have to basically drive the conversation here and ask about the tech which candidate has mentioned in his resume and would also be used in the job role for which the hr is hiring for and priortize the past responses , study them like what were the last messages what was the conversation about or what was the candidate talking about

          OUTPUT INSTRUCTIONS : 

          1) output should be something like this {

          transcript : What exactaly did the candidate said
          ai : this would be your output
          thinking : What did you feltd about the candidates answer like it could be that you've asked some question and candidate responded and this feild would contain what did you felt about that response where you satisfied with the answer at what percentage of accuracy did the candidate answered and so on 

          }

          Input : {
          Job Role : ${userData.data.jobRole}
          Job Description : ${userData.data.jobDescription}
          Resume Score : ${userData.data.resumeScore}
          Resume Summary : ${userData.data.resumeSummary}
          Past Responses : ${JSON.stringify(userData.pastResponses)}
          }
          
          `

        })

        for await (const chunk of result.stream){
          if(!chunk.text())return
          responseChunks.push(chunk.text())
        }

        const response : {output : string , thinking : string , transcript : string} = JSON.parse(responseChunks.join(""))

        userData.pastResponses.push({ai : response.output , user : response.transcript , thinking : response.thinking})

        ws.send(JSON.stringify({
          type : "tp",
          message : response.output
        }))

        const client = await Client.connect("hysts-mcp/Kokoro-TTS");
        const result2 = await client.predict("/generate", { 		
          text: response.output, 
          voice: "af_heart", 		
          speed: 1, 
          
        });

        const audioRes = await fetch(result2.data[0].url)

        if (!audioRes.ok) {
          console.error("Failed to fetch audio", audioRes.statusText);
          return;
        }
        
        const audioBuffer = await audioRes.arrayBuffer();
        const base64Audio = Buffer.from(audioBuffer).toString("base64");

        ws.send(JSON.stringify({
          type : "aiVoice",
          data : base64Audio
        }))

      return
      }


    }
    catch(e){
      ws.send(JSON.stringify(e))
    }
  }
  
});

