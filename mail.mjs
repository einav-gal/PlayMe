export function resendMailer({apiKey,from,fetchImpl=fetch}) {
 if(!apiKey||!from)throw new Error('RESEND_API_KEY and MAIL_FROM are required.');
 return async ({to,code})=>{
  const response=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({from,to:[to],subject:'FRICTION | Sign-in code / קוד כניסה',text:`Your sign-in code: ${code}\nThis code expires in ten minutes and can be used once. Do not share it. If you did not request it, you can ignore this email.\n\nקוד הכניסה שלך: ${code}\nהקוד תקף לעשר דקות ולשימוש חד־פעמי. אין להעביר אותו לאחרים. אם לא ביקשת להתחבר, אפשר להתעלם מההודעה.`})});
  if(!response.ok)throw new Error('Email delivery failed.');
 };
}
