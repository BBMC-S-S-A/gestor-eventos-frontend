import{g as s}from"./index-BiPC8HNX.js";const r={crear:e=>s.post("/me/sugerencias",e).then(a=>a.data),mias:()=>s.get("/me/sugerencias").then(e=>e.data)};export{r as s};
