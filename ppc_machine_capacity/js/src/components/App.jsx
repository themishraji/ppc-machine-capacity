import React from "react";
import Home from "./Home";
import Assembly from "./Assembly";
import { HashRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/kalyani.iot/Assembly" element={<Assembly />} />
        <Route path="/" element={<Home />} />
      </Routes>
    </Router>
  );
}

export default App;