import React, { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import "./hobbing.css";
import { useParams } from "react-router-dom";

// Image imports
import halfshot from "../../../resources/machine.png";
import assemblyImg from "../../../resources/assembly.png";
import hobbingImg from "../../../resources/hobbing.png";
import broachingImg from "../../../resources/broaching.png";
import inductionImg from "../../../resources/induction.png";
import hardTurningImg from "../../../resources/turningmachine.png";
import vmcImg from "../../../resources/vmc.png";
import geargrindingImg from "../../../resources/geargrinding.png";
import gundrillingImg from "../../../resources/gundrilling.png";
import honingImg from "../../../resources/honing.png";
import shotpeeningImg from "../../../resources/shotpeening.png";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const Assembly = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [Parameter, setParameter] = useState("cap_hrs");
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [machines, setMachines] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState([]);
  const [apiData, setApiData] = useState([]);
  const operationName = localStorage.getItem("operationName") || "Hobbing";
  const [plantFilter, setPlantFilter] = useState("All");
  const staticPlants = ["Ambethan-1", "Ambethan-2", "Khed"];
  const [activeTab, setActiveTab] = useState(operationName || "Hobbing");

  useEffect(() => {
    if (operationName) setActiveTab(operationName);
  }, [operationName]);

  React.useEffect(() => {
    fetch("http://localhost:8080/api/v1/collection/kln_capacity_schedule")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Network response was not ok");
        }
        return res.json();
      })
      .then((data) => {
        setApiData(data.objects || []);
      })
      .catch((error) => {
        console.error("API Fetch Error:", error);
      });
  }, []);

  useEffect(() => {
    if (operationName) {
      setActiveTab(operationName);
    }
  }, [operationName]);

  const operationImages = {
    assembly: assemblyImg,
    hobbing: hobbingImg,
    Broaching: broachingImg,
    Induction: inductionImg,
    turningmachine: hardTurningImg,
    VMC: vmcImg,
    // ODgrinding : odGrindingImg,
    geargrinding: geargrindingImg,
    gundrilling: gundrillingImg,
    honing: honingImg,
    ShotPeening: shotpeeningImg,
  };

  const selectedImage = operationImages[operationName] || halfshot;

  useEffect(() => {
    if (!operationName) return; // <- Yeh add karna zaroori hai

    setIsLoading(true);
    fetch(
      `http://localhost:8080/api/v1/collection/kln_capacity_schedule?$filter=machine_operation eq '${operationName}'`
    )
      .then((response) => response.json())
      .then((data) => {
        const parsedMachines = data.objects.map((item) => ({
          name: item.work_center || "Unknown",
          usage: item.util,
          image: "../../../resources/halfshot.png",
          capacity: `${item.days_booked?.toFixed(2) || 0} Hrs.`,
          schedule: `${item.schedule_qty || 0} Qty`,
          part: item.part_name || "N/A",
          die: item.die_no || "N/A",
          plant: item.plant_code,
        }));
        setMachines(parsedMachines);
      })
      .catch((error) => console.error("Error fetching data:", error))
      .finally(() => setIsLoading(false));
  }, [operationName]);

  const handleApplyFilters = async () => {
    if (!startDate || !endDate) {
      alert("Please select both start and end dates");
      return;
    }

    let filterString = `machine_operation eq '${operationName}' and order_date ge '${startDate}T00:00:00' and order_date le '${endDate}T00:00:00'`;

    // Add plant filter if it's not set to 'All'
    if (plantFilter && plantFilter !== "All" && plantFilter !== "All Plant") {
      filterString += ` and plant_code eq '${plantFilter}'`;
    }

    const apiUrl = `http://localhost:8080/api/v1/collection/kln_capacity_schedule?$filter=${encodeURIComponent(
      filterString
    )}&$orderby=order_date desc`;

    try {
      const response = await fetch(apiUrl);
      const json = await response.json();
      setData(json.objects || []);
      setActiveTab("Hobbing");
    } catch (error) {
      console.error("API fetch error:", error);
    }
  };

  return (
    <div className="assembly-container">
      <div className="header-section">
        <h1 className="page-title">{operationName} Dashboard</h1>
      </div>

      {isLoading ? (
        <div className="loading-animation">
          <div className="spinner"></div>
          <p>Fetching machine data...</p>
        </div>
      ) : (
        <div className="dashboard-grid">
          {machines.map((machine, index) => (
            <div
              className="machine-card"
              key={index}
              onClick={() => {
                setSelectedMachine(machine);
                setIsModalOpen(true);
              }}
            >
              <div className="card-header">
                <h3 className="machine-title">{machine.name}</h3>
                <div
                  className={`usage-indicator ${
                    machine.usage > 70
                      ? "high"
                      : machine.usage > 30
                      ? "medium"
                      : "low"
                  }`}
                >
                  {machine.usage}%
                </div>
              </div>
              <div className="machine-image-container">
                <img
                  src={selectedImage}
                  alt={`${operationName} Machine`}
                  className="machine-image"
                />
              </div>
              <div className="machine-details">
                <div className="detail-row">
                  <span className="detail-label">Plant:</span>
                  <span className="detail-value">{machine.plant}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Capacity:</span>
                  <span className="detail-value">{machine.capacity}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Schedule:</span>
                  <span className="detail-value">{machine.schedule}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Part:</span>
                  <span className="detail-value">{machine.part}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Die No:</span>
                  <span className="detail-value">{machine.die}</span>
                </div>
              </div>
              <div className="card-footer">
                <span className="view-details">View Details →</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{operationName} Analytics</h2>
              <div className="tab-switcher">
                <button
                  className={`tab-button ${
                    activeTab === "Hobbing" ? "active" : ""
                  }`}
                  onClick={() => setActiveTab("Hobbing")}
                >
                  Table View
                </button>
                <button
                  className={`tab-button ${
                    activeTab === "Spline-rolling" ? "active" : ""
                  }`}
                  onClick={() => setActiveTab("Spline-rolling")}
                >
                  Analytics
                </button>
              </div>
            </div>

            <div className="modal-filters">
              <div className="filter-group">
                <label>Plant</label>
                <select
                  value={plantFilter}
                  onChange={(e) => setPlantFilter(e.target.value)}
                  className="parameter-select"
                >
                  <option value="">All Plant</option>
                  {staticPlants.map((plant, idx) => (
                    <option key={idx} value={plant}>
                      {plant}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label>Date Range</label>
                <div className="date-range">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="date-input"
                  />
                  <span className="date-separator">to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="date-input"
                  />
                </div>
              </div>

              <div className="filter-group">
                <label>Parameters</label>
                <select
                  value={Parameter}
                  onChange={(e) => setParameter(e.target.value)}
                  className="parameter-select"
                >
                  <option value="cap_hrs">Cap Hrs</option>
                  <option value="days_booked">Days Booked</option>
                  <option value="gap_hrs">Gap Hrs</option>
                </select>
              </div>

              <button className="apply-filters" onClick={handleApplyFilters}>
                Apply Filters
              </button>
            </div>

            <div className="tab-content">
              {activeTab === "Hobbing" && selectedMachine && (
                <div className="table-content">
                  <table className="modal-table styled-table">
                    <thead>
                      <tr>
                        <th>Work Center</th>
                        <th>
                          {data.length > 0
                            ? new Date(data[0].order_date).toLocaleString(
                                "default",
                                {
                                  month: "long",
                                }
                              )
                            : "Month"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((row, index) => (
                        <tr key={index}>
                          <td>{row.work_center}</td>
                          <td>{row[Parameter]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === "Spline-rolling" && (
                <div className="analytics-grid">
                  {data.length > 0 ? (
                    <div className="chart-card">
                      <h3 className="chart-title">
                        {operationName} -{" "}
                        {Parameter.replace(/_/g, " ").toUpperCase()} Analysis
                      </h3>
                      <div className="chart-container">
                        <Bar
                          data={{
                            labels: data.map(
                              (item, index) =>
                                item.work_center || `Machine ${index + 1}`
                            ),
                            datasets: [
                              {
                                label: Parameter.replace(
                                  /_/g,
                                  " "
                                ).toUpperCase(),
                                data: data.map((item) => {
                                  const value = item[Parameter];
                                  return typeof value === "number" ? value : 0;
                                }),
                                backgroundColor: "#4e73df",
                                borderRadius: 4,
                              },
                            ],
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: {
                                display: true,
                                labels: { color: "#858796" },
                              },
                              tooltip: {
                                backgroundColor: "#2e3742",
                                titleFont: { size: 14 },
                                bodyFont: { size: 12 },
                                padding: 10,
                                cornerRadius: 6,
                                callbacks: {
                                  label: function (context) {
                                    const label = Parameter.replace(
                                      /_/g,
                                      " "
                                    ).toUpperCase();
                                    return `${label}: ${context.parsed.y}`;
                                  },
                                },
                              },
                            },
                            scales: {
                              y: {
                                beginAtZero: true,
                                grid: { color: "#f0f2f5" },
                                ticks: { color: "#858796" },
                                title: {
                                  display: true,
                                  text: Parameter.replace(
                                    /_/g,
                                    " "
                                  ).toUpperCase(),
                                  color: "#858796",
                                },
                              },
                              x: {
                                grid: { display: false },
                                ticks: {
                                  color: "#858796",
                                  maxRotation: 45,
                                  minRoSSStation: 45,
                                },
                                title: {
                                  display: true,
                                  text: "Work Centers",
                                  color: "#858796",
                                },
                              },
                            },
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>No data available for selected filters.</div>
                  )}
                </div>
              )}
            </div>

            <button
              className="close-modal"
              onClick={() => setIsModalOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assembly;
