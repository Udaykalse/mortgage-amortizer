// script.js
document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const loanAmountInput = document.getElementById('loan-amount');
    const loanAmountRange = document.getElementById('loan-amount-range');
    const interestRateInput = document.getElementById('interest-rate');
    const interestRateRange = document.getElementById('interest-rate-range');
    const loanTermInput = document.getElementById('loan-term');
    const loanTermRange = document.getElementById('loan-term-range');
    const extraPaymentInput = document.getElementById('extra-payment');
    const calculateBtn = document.getElementById('calculate-btn');
    
    const monthlyPaymentEl = document.getElementById('monthly-payment');
    const totalInterestEl = document.getElementById('total-interest');
    const totalPaymentEl = document.getElementById('total-payment');
    const payoffTimeEl = document.getElementById('payoff-time');
    const amortizationBody = document.getElementById('amortization-body');
    
    let paymentChart = null;
    
    // Sync range and number inputs
    loanAmountInput.addEventListener('input', () => {
        loanAmountRange.value = loanAmountInput.value;
        calculateLoan();
    });
    
    loanAmountRange.addEventListener('input', () => {
        loanAmountInput.value = loanAmountRange.value;
        calculateLoan();
    });
    
    interestRateInput.addEventListener('input', () => {
        interestRateRange.value = interestRateInput.value;
        calculateLoan();
    });
    
    interestRateRange.addEventListener('input', () => {
        interestRateInput.value = interestRateRange.value;
        calculateLoan();
    });
    
    loanTermInput.addEventListener('input', () => {
        loanTermRange.value = loanTermInput.value;
        calculateLoan();
    });
    
    loanTermRange.addEventListener('input', () => {
        loanTermInput.value = loanTermRange.value;
        calculateLoan();
    });
    
    extraPaymentInput.addEventListener('input', calculateLoan);
    calculateBtn.addEventListener('click', calculateLoan);
    
    // Initial calculation
    calculateLoan();
    
    function calculateLoan() {
        // Get input values
        const loanAmount = parseFloat(loanAmountInput.value);
        const annualInterestRate = parseFloat(interestRateInput.value);
        const loanTermYears = parseInt(loanTermInput.value);
        const extraPayment = parseFloat(extraPaymentInput.value) || 0;
        
        // Calculate monthly values
        const monthlyInterestRate = annualInterestRate / 100 / 12;
        const totalPayments = loanTermYears * 12;
        
        // Calculate monthly payment using the formula
        let monthlyPayment;
        if (monthlyInterestRate === 0) {
            monthlyPayment = loanAmount / totalPayments;
        } else {
            monthlyPayment = loanAmount * 
                (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, totalPayments)) / 
                (Math.pow(1 + monthlyInterestRate, totalPayments) - 1);
        }
        
        // Calculate total payment and interest
        const totalPayment = monthlyPayment * totalPayments;
        const totalInterest = totalPayment - loanAmount;
        
        // Calculate with extra payments
        const resultWithExtra = calculateWithExtraPayments(
            loanAmount, annualInterestRate, loanTermYears, extraPayment
        );
        
        // Update UI
        monthlyPaymentEl.textContent = `$${monthlyPayment.toFixed(2)}`;
        totalInterestEl.textContent = `$${totalInterest.toFixed(2)}`;
        totalPaymentEl.textContent = `$${totalPayment.toFixed(2)}`;
        payoffTimeEl.textContent = `${resultWithExtra.payoffYears} years, ${resultWithExtra.payoffMonths} months`;
        
        // Update chart
        updateChart(loanAmount, totalInterest);
        
        // Update amortization table
        updateAmortizationTable(resultWithExtra.amortizationSchedule);
    }
    
    function calculateWithExtraPayments(loanAmount, annualInterestRate, loanTermYears, extraPayment) {
        const monthlyInterestRate = annualInterestRate / 100 / 12;
        const totalPayments = loanTermYears * 12;
        let balance = loanAmount;
        let totalPaid = 0;
        let interestPaid = 0;
        let principalPaid = 0;
        let months = 0;
        
        // Calculate regular monthly payment
        let monthlyPayment;
        if (monthlyInterestRate === 0) {
            monthlyPayment = loanAmount / totalPayments;
        } else {
            monthlyPayment = loanAmount * 
                (monthlyInterestRate * Math.pow(1 + monthlyInterestRate, totalPayments)) / 
                (Math.pow(1 + monthlyInterestRate, totalPayments) - 1);
        }
        
        const totalMonthlyPayment = monthlyPayment + extraPayment;
        const amortizationSchedule = [];
        
        while (balance > 0 && months < totalPayments * 2) { // Cap at double the original term
            months++;
            
            // Calculate interest for this month
            const monthlyInterest = balance * monthlyInterestRate;
            interestPaid += monthlyInterest;
            
            // Calculate principal for this month
            let monthlyPrincipal = totalMonthlyPayment - monthlyInterest;
            
            // If this is more than the remaining balance, adjust
            if (monthlyPrincipal > balance) {
                monthlyPrincipal = balance;
            }
            
            principalPaid += monthlyPrincipal;
            
            // Update balance
            balance -= monthlyPrincipal;
            totalPaid += totalMonthlyPayment;
            
            // Add to amortization schedule (only yearly entries to keep table manageable)
            if (months % 12 === 0 || balance <= 0) {
                amortizationSchedule.push({
                    year: Math.ceil(months / 12),
                    interestPaid: interestPaid,
                    principalPaid: principalPaid,
                    remainingBalance: balance > 0 ? balance : 0
                });
            }
            
            // If balance is paid off, break
            if (balance <= 0) {
                break;
            }
        }
        
        return {
            payoffYears: Math.floor(months / 12),
            payoffMonths: months % 12,
            totalPaid: totalPaid,
            interestPaid: interestPaid,
            amortizationSchedule: amortizationSchedule
        };
    }
    
    function updateChart(principal, interest) {
        const ctx = document.getElementById('payment-chart').getContext('2d');
        
        // Destroy existing chart if it exists
        if (paymentChart) {
            paymentChart.destroy();
        }
        
        // Create new chart
        paymentChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Principal', 'Interest'],
                datasets: [{
                    data: [principal, interest],
                    backgroundColor: [
                        '#3498db',
                        '#e74c3c'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.raw;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `$${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    function updateAmortizationTable(schedule) {
        // Clear existing table rows
        amortizationBody.innerHTML = '';
        
        // Add new rows
        schedule.forEach(year => {
            const row = document.createElement('tr');
            
            const yearCell = document.createElement('td');
            yearCell.textContent = year.year;
            row.appendChild(yearCell);
            
            const interestCell = document.createElement('td');
            interestCell.textContent = `$${year.interestPaid.toFixed(2)}`;
            row.appendChild(interestCell);
            
            const principalCell = document.createElement('td');
            principalCell.textContent = `$${year.principalPaid.toFixed(2)}`;
            row.appendChild(principalCell);
            
            const balanceCell = document.createElement('td');
            balanceCell.textContent = `$${year.remainingBalance.toFixed(2)}`;
            row.appendChild(balanceCell);
            
            amortizationBody.appendChild(row);
        });
    }
});