package com.smarttransit.analytics.service;

import com.smarttransit.entity.Bus;
import com.smarttransit.entity.Driver;
import com.smarttransit.entity.Trip;
import com.smarttransit.repository.BusRepository;
import com.smarttransit.repository.DriverRepository;
import com.smarttransit.repository.EmergencyAlertRepository;
import com.smarttransit.repository.TripRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReportExportService {

    private final BusRepository busRepository;
    private final TripRepository tripRepository;
    private final DriverRepository driverRepository;
    private final EmergencyAlertRepository emergencyAlertRepository;

    public ReportExportService(BusRepository busRepository,
                               TripRepository tripRepository,
                               DriverRepository driverRepository,
                               EmergencyAlertRepository emergencyAlertRepository) {
        this.busRepository = busRepository;
        this.tripRepository = tripRepository;
        this.driverRepository = driverRepository;
        this.emergencyAlertRepository = emergencyAlertRepository;
    }

    public byte[] generateFleetReportCsv() {
        StringBuilder csv = new StringBuilder();
        csv.append("Bus ID,Registration Number,Bus Number,Bus Type,Model,Capacity,Fuel Type,Status\n");

        List<Bus> buses = busRepository.findAll();
        for (Bus bus : buses) {
            csv.append(escape(bus.getId())).append(",")
                    .append(escape(bus.getRegistrationNumber())).append(",")
                    .append(escape(bus.getBusNumber())).append(",")
                    .append(escape(bus.getBusType())).append(",")
                    .append(escape(bus.getModel())).append(",")
                    .append(bus.getCapacity()).append(",")
                    .append(escape(bus.getFuelType())).append(",")
                    .append(escape(bus.getStatus())).append("\n");
        }

        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] generateTripReportCsv() {
        StringBuilder csv = new StringBuilder();
        csv.append("Trip ID,Route Number,Route Name,Bus Number,Driver Name,Status,Scheduled Start,Scheduled End,Delay Minutes\n");

        List<Trip> trips = tripRepository.findAll();
        for (Trip trip : trips) {
            String routeNum = trip.getRoute() != null ? trip.getRoute().getRouteNumber() : "";
            String routeName = trip.getRoute() != null ? trip.getRoute().getRouteName() : "";
            String busNum = trip.getBus() != null ? trip.getBus().getBusNumber() : "";
            String driverName = (trip.getDriver() != null && trip.getDriver().getUser() != null)
                    ? trip.getDriver().getUser().getName() : "";

            csv.append(escape(trip.getId())).append(",")
                    .append(escape(routeNum)).append(",")
                    .append(escape(routeName)).append(",")
                    .append(escape(busNum)).append(",")
                    .append(escape(driverName)).append(",")
                    .append(escape(trip.getStatus())).append(",")
                    .append(escape(trip.getScheduledStartTime())).append(",")
                    .append(escape(trip.getActualEndTime())).append(",")
                    .append(trip.getDelayMinutes()).append("\n");
        }

        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] generateDriverReportCsv() {
        StringBuilder csv = new StringBuilder();
        csv.append("Driver ID,Driver Name,License Number,Phone,Status,Experience Years,Emergency Alerts Count\n");

        List<Driver> drivers = driverRepository.findAll();
        for (Driver driver : drivers) {
            String name = driver.getUser() != null ? driver.getUser().getName() : "";
            String phone = driver.getUser() != null ? driver.getUser().getPhone() : "";
            long alertsCount = emergencyAlertRepository.findByDriverIdOrderByCreatedAtDesc(driver.getId()).size();

            csv.append(escape(driver.getId())).append(",")
                    .append(escape(name)).append(",")
                    .append(escape(driver.getLicenseNumber())).append(",")
                    .append(escape(phone)).append(",")
                    .append(escape(driver.getStatus())).append(",")
                    .append(driver.getExperienceYears()).append(",")
                    .append(alertsCount).append("\n");
        }

        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private String escape(Object value) {
        if (value == null) {
            return "";
        }
        String str = value.toString();
        if (str.contains(",") || str.contains("\"") || str.contains("\n")) {
            return "\"" + str.replace("\"", "\"\"") + "\"";
        }
        return str;
    }
}
