import connectDB from './DB/index.js'
import {app} from './app.js'

const port = Number(process.env.PORT) || 8000

connectDB()
.then(()=>{
    app.listen(port, () => {
        console.log(`Server is running at port: ${port}`);
    })
})
.catch((err) => {
    console.log("MONGO db connection failed !!! ", err);
})
