//stores all the NBA player information
let allPlayers = [];

//stats that we can choose
const statistics = {
    PointsPerGame: {
        title: "Points Per Game",
        label: "Points per game",
        unit: " PPG",
        color: "#F28C28"
    },

    ReboundsPerGame: {
        title: "Rebounds Per Game",
        label: "Rebounds per game",
        unit: " RPG",
        color: "#2A9D8F"
    },

    AssistsPerGame: {
        title: "Assists Per Game",
        label: "Assists per game",
        unit: " APG",
        color: "#3B82F6"
    },

    ThreePointPct: {
        title: "Three-Point Percentage",
        label: "Three-point percentage",
        unit: "%",
        color: "#8B5CF6"
    }
};

//read the NBA CSV file
d3.csv("NBAPlayers2024_clean.csv").then(function(data) {

    //convert the numbers from text into actual numbers
    allPlayers = data.map(function(d) {
        return {
            Player: d.Player,
            Team: (d.Team === "2TM" || d.Team === "3TM")
    ? "Multiple Teams"
    : d.Team,
            Position: d.Position,
            Games: +d.Games,
            MinutesPerGame: +d.MinutesPerGame,
            PointsPerGame: +d.PointsPerGame,
            ReboundsPerGame: +d.ReboundsPerGame,
            AssistsPerGame: +d.AssistsPerGame,
            ThreePointPct: d.ThreePointPct.trim() === ""
                ? null
                : +d.ThreePointPct
        };
    });

    //show the player statistics
    showStatistics();

    //add the NBA teams to the dropdown
    const teams = [...new Set(allPlayers.map(d => d.Team))].sort();

    d3.select("#teamFilter")
        .selectAll("option.team")
        .data(teams)
        .enter()
        .append("option")
        .attr("class", "team")
        .attr("value", d => d)
        .text(d => d);

    //draw the first chart
    drawChart();

    //update the chart when a dropdown changes
    d3.select("#metricSelect").on("change", drawChart);
    d3.select("#teamFilter").on("change", drawChart);

}).catch(function(error) {
    console.error("There was a problem loading the NBA data:", error);
    d3.select("#chartTitle")
        .text("Could not load the NBA data. Check the CSV file.");
});


//show the three statistics at the top
function showStatistics() {

    const totalPlayers = allPlayers.length;

    const averagePoints = d3.mean(
        allPlayers,
        d => d.PointsPerGame
    );

    const topScorer = allPlayers.reduce(function(best, player) {
        return player.PointsPerGame > best.PointsPerGame
            ? player
            : best;
    });

    d3.select("#totalPlayers")
        .text(totalPlayers);

    d3.select("#averagePoints")
        .text(averagePoints.toFixed(1));

    d3.select("#topScorer")
        .text(topScorer.Player + " (" + topScorer.PointsPerGame + ")");
}


//create the interactive bar chart
function drawChart() {

    // Get the selected statistic and team
    const selectedMetric = d3.select("#metricSelect").property("value");
    const selectedTeam = d3.select("#teamFilter").property("value");

    const selectedStat = statistics[selectedMetric];

    //filter players by team
    let filteredPlayers = allPlayers.filter(function(player) {
        return selectedTeam === "All" || player.Team === selectedTeam;
    });

    //ignore missing values for the selected statistic
    filteredPlayers = filteredPlayers.filter(function(player) {
        return player[selectedMetric] !== null;
    });

    //sort from highest to lowest and select the top 10
    filteredPlayers.sort(function(a, b) {
        return d3.descending(a[selectedMetric], b[selectedMetric]);
    });

    const topPlayers = filteredPlayers.slice(0, 10);

    //change the chart title
    const teamName = selectedTeam === "All"
        ? "All Teams"
        : selectedTeam;

    d3.select("#chartTitle")
        .text("Top 10 Players - " + selectedStat.title + " (" + teamName + ")");

    //find the chart area
    const chartContainer = document.querySelector(".chart-container");

    const width = Math.max(chartContainer.clientWidth - 20, 550);
    const height = 480;

    const margin = {
        top: 25,
        right: 25,
        bottom: 115,
        left: 65
    };

    //select the SVG chart
    const svg = d3.select("#playerChart");

    svg.selectAll("*").remove();

    svg.attr("width", width)
        .attr("height", height);

    //check if there is data to display
    if (topPlayers.length === 0) {
        svg.append("text")
            .attr("x", width / 2)
            .attr("y", height / 2)
            .attr("text-anchor", "middle")
            .text("No player information available.");

        return;
    }

    //make the X scale for player names
    const xScale = d3.scaleBand()
        .domain(topPlayers.map(d => d.Player))
        .range([margin.left, width - margin.right])
        .padding(0.2);

    //make the Y scale for player statistics
    const maxValue = d3.max(topPlayers, d => d[selectedMetric]);

    const yScale = d3.scaleLinear()
        .domain([0, maxValue * 1.15])
        .nice()
        .range([height - margin.bottom, margin.top]);

    //add the X axis
    svg.append("g")
        .attr("class", "axis")
        .attr("transform", "translate(0," + (height - margin.bottom) + ")")
        .call(d3.axisBottom(xScale))
        .selectAll("text")
        .attr("transform", "rotate(-35)")
        .style("text-anchor", "end")
        .attr("dx", "-0.5em")
        .attr("dy", "0.15em");

    //add the Y axis
    svg.append("g")
        .attr("class", "axis")
        .attr("transform", "translate(" + margin.left + ",0)")
        .call(d3.axisLeft(yScale));

    //add the Y axis title
    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -(height - margin.bottom - margin.top) / 2)
        .attr("y", 18)
        .attr("text-anchor", "middle")
        .text(selectedStat.label);

    //get the tooltip
    const tooltip = d3.select("#tooltip");

    //the bars
    svg.selectAll(".bar")
        .data(topPlayers)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", d => xScale(d.Player))
        .attr("y", d => yScale(d[selectedMetric]))
        .attr("width", xScale.bandwidth())
        .attr("height", d => {
            return height - margin.bottom - yScale(d[selectedMetric]);
        })
        .attr("fill", selectedStat.color)

        //show player information when hovering
        .on("mouseover", function(event, d) {

            tooltip
                .style("opacity", 1)
                .html(
                    "<strong>" + d.Player + "</strong><br>" +
                    "Team: " + d.Team + "<br>" +
                    "Position: " + d.Position + "<br>" +
                    selectedStat.label + ": " +
                    d[selectedMetric] + selectedStat.unit + "<br>" +
                    "Minutes per game: " + d.MinutesPerGame + "<br>" +
                    "Games played: " + d.Games
                );
        })

        //move the tooltip with the mouse
        .on("mousemove", function(event) {
            tooltip
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY + 12) + "px");
        })

        //hide the tooltip when the mouse leaves
        .on("mouseout", function() {
            tooltip.style("opacity", 0);
        });

    //add values above the bars
    svg.selectAll(".bar-label")
        .data(topPlayers)
        .enter()
        .append("text")
        .attr("class", "bar-label")
        .attr("x", d => xScale(d.Player) + xScale.bandwidth() / 2)
        .attr("y", d => yScale(d[selectedMetric]) - 7)
        .attr("text-anchor", "middle")
        .style("font-size", "12px")
        .text(d => d[selectedMetric]);
}


//redraw the chart if the browser window changes size
window.addEventListener("resize", function() {
    if (allPlayers.length > 0) {
        drawChart();
    }
});