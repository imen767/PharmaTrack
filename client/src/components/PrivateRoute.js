import { Navigate } from "react-router-dom";

function PrivateRoute({ children }){
    const token=localStorage.getItem("token");
    if(!token){
        return <Navigate to="/" />;
    }
    try{
        const payload=JSON.parse(atob(token.split(".")[1]));
        const now=Math.floor(Date.now()/1000);
        if(payload.exp < now){
            localStorage.removeItem("token");
            return <Navigate to="/" />;
        }
    } catch (err) {
        localStorage.removeItem("token");
        return <Navigate to="/" />;
    }
    return children;
}
export default PrivateRoute;
       