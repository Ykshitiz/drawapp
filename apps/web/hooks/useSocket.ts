import { useEffect, useState } from "react";
import { WS_URL } from "../app/config";


export function useSocket(){
    const [loading,setLoading]=useState(true);
    const [socket,setSocket]=useState<WebSocket>();

    useEffect(()=>{
        const ws=new WebSocket(`${WS_URL}?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIyYjJhMTU2ZS1hY2FlLTQzOTktYTBkMi0zYjI0ZWRkYzNlYWUiLCJpYXQiOjE3NTY2MzEwNTd9.B556bejtEJKThpExSIXFHp9hY0mTg8zVrweEY5vPHxM`);
        ws.onopen=()=>{
            setLoading(false);
            setSocket(ws);
        }
    },[])

    return {
        socket,
        loading
    }
         
}