import React, { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import { useNavigate } from "react-router-dom";
import "./Home.css";
import BotAssistant from "./BotAssistant"; // update path as needed
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import annotationPlugin from "chartjs-plugin-annotation";
import ChartDataLabels from "chartjs-plugin-datalabels";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  annotationPlugin,
  ChartDataLabels
);

const Home = () => {
  const navigate = useNavigate();
  const [activeOperation, setActiveOperation] = useState(null);
  const [fetchedData, setFetchedData] = useState([]);
  const [viewMode, setViewMode] = useState("graph"); // ← this line defines viewMode
  const [selectedPlant, setSelectedPlant] = useState("");
  const [scheduleData, setScheduleData] = useState([]);

  useEffect(() => {
    const baseUrl = "http://localhost:8080/internal/kln_capacity_summary";
    const url = selectedPlant
      ? `${baseUrl}?plant_code=${selectedPlant}`
      : baseUrl;

    fetch(url)
      .then((res) => res.json())
      .then((data) => setFetchedData(data.objects || []))
      .catch((err) => console.error("API Fetch Error:", err));

    fetch("http://localhost:8080/api/v1/collection/kln_capacity_schedule")
      .then((res) => res.json())
      .then((data) => setScheduleData(data.objects || []))
      .catch((err) => console.error("Schedule API Error:", err));
  }, [selectedPlant]);

  useEffect(() => {
    window.highlightTableTab = () => {
      setViewMode("table");
      const tabBtn = document.querySelector(
        ".view-toggle-buttons button:nth-child(2)"
      );
      if (tabBtn) {
        tabBtn.classList.add("blink-highlight");
        setTimeout(() => tabBtn.classList.remove("blink-highlight"), 2000);
      }
    };

    window.highlightPlantFilter = () => {
      const dropdown = document.getElementById("plant-filter");
      if (dropdown) {
        dropdown.classList.add("blink-highlight");
        setTimeout(() => dropdown.classList.remove("blink-highlight"), 2000);
      }
    };
  }, []);

  const groupedData = fetchedData.reduce((acc, item) => {
    const op = item.machine_operation;
    if (!acc[op]) acc[op] = [];
    acc[op].push(item);
    return acc;
  }, {});
  const operations = Object.keys(groupedData);

  const machineCounts = operations.map((op) =>
    groupedData[op].reduce((sum, m) => sum + m.machine_count, 0)
  );
  const utilizationPercentages = operations.map((op) =>
    Number(groupedData[op][0]?.util || 0)
  );
  const capacityHours = operations.map((op) =>
    groupedData[op].reduce((sum, m) => sum + 572 * (m.machine_count || 1), 0)
  );

  const machine_req = operations.map((op) =>
    groupedData[op][0]?.machine_req || 0
  );
  const gaphours = operations.map((op) =>
    Number(groupedData[op][0]?.gap_hrs || 0)
  );

  const rawCapHrs = operations.map((op) =>
    Number(groupedData[op][0]?.cap_hrs || 0)
  );

  const rawdaysbooked = operations.map((op) =>
    Number(groupedData[op][0]?.days_booked || 0)
  );

  const usedCapacities = rawCapHrs;
  const availableCapacities = capacityHours.map((total, idx) =>
    Math.max(total - usedCapacities[idx], 0)
  );

  const rawDaysBooked = operations.map((op) =>
    Number(groupedData[op][0]?.days_booked || 0)
  );

  const idealCycleTimes = operations.map((op) =>
    Number(groupedData[op][0]?.ideal_cycle_time || 0)
  );

  const overCapacities = capacityHours.map((total, idx) =>
    usedCapacities[idx] > total ? usedCapacities[idx] - total : 0
  );
  const scheduledQuantities = operations.map((op) =>
    groupedData[op].reduce((sum, m) => sum + (m.schedule_qty || 0), 0)
  );

  // Sort by utilization %
  const sortedIndices = utilizationPercentages
    .map((val, idx) => ({ val, idx }))
    .sort((a, b) => b.val - a.val)
    .map((obj) => obj.idx);

  const sortedOps = sortedIndices.map((i) => operations[i]);
  const sortedUsed = sortedIndices.map((i) => usedCapacities[i]);
  const sortedAvail = sortedIndices.map((i) => availableCapacities[i]);
  const sortedOver = sortedIndices.map((i) => overCapacities[i]);
  const sortedUtil = sortedIndices.map((i) => utilizationPercentages[i]);
  const sortedMachines = sortedIndices.map((i) => machineCounts[i]);
  const sortedIdealCT = sortedIndices.map((i) => idealCycleTimes[i]);
  const sortedRawCap = sortedIndices.map((i) => rawCapHrs[i]);
  const GapHrs = sortedIndices.map((i) => gaphours[i]);
  const sortedTotalCap = sortedIndices.map((i) => capacityHours[i]);
  const sortedMachineReq = sortedIndices.map((i) => machine_req[i]);
  const sortedDaysBooked = sortedIndices.map((i) => rawDaysBooked[i]);
  const sortedQty = sortedIndices.map((i) => scheduledQuantities[i]);
  const maxUtilization = Math.max(...sortedUtil);

  const data = {
    labels: sortedOps,
    datasets: [
      {
        label: "Capacity Booked (Hrs)",
        data: sortedUsed,
        backgroundColor: function (context) {
          const index = context.dataIndex;
          const used = sortedUsed[index];
          const avail = sortedTotalCap[index];
          return used === avail ? "#facc15" : "#22c55e"; // yellow if equal, green otherwise
        },
        stack: "stack1",
        xAxisID: "x",
        // borderRadius: 20,
        datalabels: {
          display: function (context) {
            return context.parsed && context.parsed.x > 0;
          },
          formatter: (value) => (value > 0 ? value.toFixed(1) : ""),
          color: "#ffffff",
          font: { size: 10, weight: "bold" },
          anchor: "center",
          align: "center",
          clip: false,
        },
      },

      {
        label: "Spare (Hrs)",
        data: sortedAvail,
        backgroundColor: "#3b82f6", // blue
        stack: "stack1",
        xAxisID: "x",
        borderRadius: 10,
        datalabels: {
          display: function (context) {
            return context.parsed && context.parsed.x > 0;
          },
          formatter: (value) => (value > 0 ? value.toFixed(1) : ""),
          color: "#ffffff",
          font: { size: 10, weight: "bold" },
          anchor: "center",
          align: "center",
          clip: false,
        },
      },

      {
        label: "Overloaded (Hrs)",
        data: sortedOver,
        backgroundColor: "#ef4444",
        stack: "stack1",
        xAxisID: "x",
        borderRadius: 10,
        datalabels: {
          display: function (context) {
            return context.parsed && context.parsed.x > 0; // Only show if value > 0
          },
          formatter: (value) => (value > 0 ? value.toFixed(1) : ""),
          color: "#ffffff",
          font: { size: 10, weight: "bold" },
          anchor: "center",
          align: "center",
          clip: false,
        },
      },
      {
        label: "",
        data: sortedUtil,
        yAxisID: "y1",
        backgroundColor: "",
        borderRadius: 10,
        datalabels: {
          display: function (context) {
            return context.parsed && context.parsed.x > 0; // Only show if value > 0
          },
          formatter: (value) => (value > 0 ? `${value.toFixed(1)}%` : ""),
          color: "#ffffff",
          font: { size: 10, weight: "bold" },
          anchor: "center",
          align: "center",
          clip: false,
        },
      },
    ],
  };

  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    barThickness: 14,
    categoryPercentage: 0.6,
    barPercentage: 0.9,
    layout: {
      padding: {
        top: 20,
        bottom: 20,
      },
    },
    interaction: { mode: "nearest", intersect: true },
    plugins: {
      legend: {
        position: "top",
        labels: {
          font: { size: 13 },
          usePointStyle: true,
        },
      },
      datalabels: {
        display: (context) => context.parsed.x > 10,
        formatter: (value) => value.toFixed(1),
        color: "#ffffff",
        font: { size: 10, weight: "bold" },
        anchor: "end",
        align: "right",
        clip: true,
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.dataset.label;
            const value = context.raw;
            return `${label}: ${value.toFixed(1)} Hrs`;
          },
          afterBody: (context) => {
            const idx = context[0].dataIndex;
            return [
              `Machines: ${sortedMachines[idx]}`,
              `Schedule Qty: ${sortedQty[idx]}`,
              `Utilization: ${sortedUtil[idx]}%`,
              `Cap Used/Total: ${sortedRawCap[idx].toFixed(
                1
              )} / ${sortedTotalCap[idx].toFixed(1)}`,
            ];
          },
        },
        backgroundColor: "#1f2937",
        titleFont: { size: 14 },
        bodyFont: { size: 12 },
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        stacked: true,
        offset: true,
        ticks: {
          align: "center",
          padding: 10,
        },
        title: {
          display: true,
          text: "Operations",
          font: { size: 13, weight: "bold" },
          color: "#334155",
        },
        grid: { display: false },
      },
      x: {
        stacked: true,
        position: "bottom",
        title: {
          display: true,
          text: "Hours",
          font: { size: 13, weight: "bold" },
          color: "#334155",
        },
        grid: { color: "#e2e8f0" },
      },
      y1: {
        type: "linear",
        position: "right",
        title: {
          display: true,
          text: "Utilization %",
          font: { size: 13, weight: "bold" },
          color: "#334155",
        },
        grid: { drawOnChartArea: false },
        min: 0,
        max: sortedUtil.length - 1,
        reverse: true,
        ticks: {
          stepSize: 1,
          callback: function (value) {
            const index = Math.round(value);
            if (index >= 0 && index < sortedUtil.length) {
              return `${Number(sortedUtil[index]).toFixed(2)}%`;
            }
            return "";
          },
        },
      },
    },
  };

  const handleOperationClick = (op) => {
    localStorage.setItem("operationName", op);
    navigate("/kalyani.iot/Assembly");
  };

  return (
    <div className="home-container">
      <div className="home-heading">
        <h1>Capacity Planning</h1>
      </div>
      <div className="home-content">
        <div className="sidebar">
          <h3 className="sidebar-heading">Operations</h3>
          <div className="kpi-container">
            {sortedOps.map((op, index) => (
              <div
                className={`kpi-box ${activeOperation === op ? "active" : ""}`}
                key={index}
                onClick={() => handleOperationClick(op)}
              >
                <strong>{op}</strong>
                <div className="capacity-bar">
                  <div className="capacity-progress-full" />
                </div>
                <p className="kpi-subtext">
                  <span>Machines (Nos)</span>
                  <span className="kpi-number">{sortedMachines[index]}</span>
                </p>
                <p className="kpi-subtext">
                  <span>Utilization (%)</span>
                  <span className="kpi-number">
                    {sortedUtil[index].toFixed(2)}
                  </span>
                </p>
                <p className="kpi-subtext">
                  <span>Utilized / Total Available (hrs)</span>
                  <span className="kpi-number">
                    {sortedRawCap[index].toFixed(1)} /{" "}
                    {sortedTotalCap[index].toFixed(1)}
                  </span>
                </p>
                <p className="kpi-subtext">
                  <span>Scheduled (Qty)</span>
                  <span className="kpi-number">{sortedQty[index]}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="graph-section">
          <div className="graph-header">
            <div className="view-toggle-buttons">
              <button
                className={viewMode === "graph" ? "active-tab" : ""}
                onClick={() => setViewMode("graph")}
              >
                Graph
              </button>
              <button
                className={viewMode === "table" ? "active-tab" : ""}
                onClick={() => setViewMode("table")}
              >
                Table
              </button>
            </div>

            <div className="plant-filter-wrapper">
              <label htmlFor="plant-filter">Filter by Plant:</label>
              <select
                id="plant-filter"
                value={selectedPlant}
                onChange={(e) => setSelectedPlant(e.target.value)}
              >
                <option value="">All Plant</option>
                <option value="Ambethan-1">Ambethan-1</option>
                <option value="Ambethan-2">Ambethan-2</option>
                <option value="Khed">Khed</option>
              </select>
            </div>
          </div>

          <div className="chart-container">
            {viewMode === "graph" ? (
              <Bar data={data} options={options} />
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Operation</th>
                      <th>No. of Machines</th>

                      <th>Total Available (Hrs)</th>
                      <th>Scheduled Qty</th>
                      <th>Utilized (%)</th>
                      <th>Machine Req.</th>
                      <th>Days Required</th>
                      <th>Capacity Booked (Hrs)</th>
                      <th>Gap (Hrs)</th>
                      <th>Spare (Hrs)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOps.map((op, idx) => (
                      <tr key={idx}>
                        <td>{op}</td>
                        <td>{sortedMachines[idx]}</td>
                        
                        <td>{sortedTotalCap[idx].toFixed(1)}</td>
                        <td>{sortedQty[idx]}</td>
                        <td>{sortedUtil[idx].toFixed(1)}%</td>
                        <td>{sortedMachineReq[idx]?.toFixed(1)}</td>
                        <td>{sortedDaysBooked[idx].toFixed(1)}</td>
                        <td>{sortedUsed[idx].toFixed(1)}</td>
                        <td>{GapHrs[idx].toFixed(1)}</td>
                        <td>{sortedAvail[idx].toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      <BotAssistant summary={fetchedData} schedule={scheduleData} />
    </div>
  );
};

export default Home;
