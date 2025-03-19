sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/Device",
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageBox",
    "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"
], function (Fragment, MessageToast, Filter, FilterOperator, Device, DateFormat, MessageBox, ValueHelpDialog, JSONModel, BusyIndicator) {
    'use strict';
    return {

        onInit: function (oEvent) {
            var oDataModel = this.getOwnerComponent().getModel("oDataModel");
            this.oMainModel = this.getOwnerComponent().getModel("mainModel");
            this.getView().setModel(this.oMainModel, "mainModel");
            this._initModel();

        },
        _initModel: function () {
            this.oMainModel.setProperty("/I_HouseBankAccountStdVH", []);
            this.oMainModel.setProperty("/I_PaymentType", []);


        },

        onAppointButton: function (oEvent) {
            var sSelectedKey = oEvent.mParameters.id;
            var that = this;
        
            if (sSelectedKey === "com.erenho.project::sap.suite.ui.generic.template.ListReport.view.ListReport::PYMBATCH_Bank--onAppointButton-tab0") {
                MessageBox.error("Ödeme talimatı için bu işlev kullanılabilir!");
            } else {
                // Kullanıcı bilgilerini al
                var sUserName = "";
                if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                    var oUserInfo = sap.ushell.Container.getUser();
                    sUserName = oUserInfo.getFullName() || oUserInfo.getId();
                } else {
                    sUserName = "Kullanıcı Bilgisi Bulunamadı";
                }
        
                // Yetki kontrolü için OData Model'ini kullanarak `I_Authorization_Bank` tablosundan kullanıcıyı sorgula
                var oModel = this.getView().getModel(); 
        
                oModel.read("/I_Authorization_Bank", {
                    filters: [
                        new Filter("Username", FilterOperator.EQ, sUserName)
                    ],
                    success: function (oData) {
                        if (oData.results.length > 0) {
                            var oUserAuth = oData.results[0]; // Kullanıcının yetki kaydını al
                            if (oUserAuth.Appoint === "Y") {
                                // Kullanıcının yetkisi var, işlemi devam ettir
                                that._openAppointDialog();
                            } else {
                                // Kullanıcının yetkisi yok, hata mesajı göster
                                MessageBox.error("Bu işlemi gerçekleştirme yetkiniz bulunmamaktadır.");
                            }
                        } else {
                            // Kullanıcı kaydı bulunamadıysa hata mesajı göster
                            MessageBox.error("Yetkilendirme tablosunda kullanıcı kaydı bulunamadı.");
                        }
                    },
                    error: function (oError) {
                        MessageBox.error("Yetki sorgusu sırasında hata oluştu.");
                    }
                });
            }
        },
        
        // Yetkili kullanıcı için açılan dialog fonksiyonu
        _openAppointDialog: function () {
            var that = this;
            this._resetDialogData(); // Dialog verilerini sıfırla
        
            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);
            });
        
            this.oMainModel.setProperty("/SelectedItems", aData);
        
            this.excelSheetsData = [];
            var oView = this.getView();
            if (!this.pDialog) {
                Fragment.load({
                    id: "uploadDialogSet",
                    name: "com.erenho.project.ext.fragment.appoint",
                    type: "XML",
                    controller: this
                }).then((oDialog) => {
                    this.pDialog = oDialog;
                    this.pDialog.open();
                });
            } else {
                this.pDialog.open();
            }
        },
        // Function to open the value help dialog
        onBankAccountValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel(); // Assuming the default model is set
            var that = this

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialog) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialog", // Path to the value help dialog fragment
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialog = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialog);
                    this._oValueHelpDialog.open();
                }.bind(this));
            } else {
                this._oValueHelpDialog.open();
            }
            oModel.read("/I_HouseBankAccountStdVH", {
                urlParameters: {
                    "$top": 10000
                },
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_HouseBankAccountStdVH", sData);
                    this.hideBusyIndicator();
                }.bind(that),
                error: function (oError) {
                    this.hideBusyIndicator();
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },


        onPaymentValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel(); // Assuming the default model is set
            var that = this

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialogPayment) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialogPayment", // Path to the value help dialog fragment
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialogPayment = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialogPayment);
                    this._oValueHelpDialogPayment.open();
                }.bind(this));
            } else {
                this._oValueHelpDialogPayment.open();
            }
            oModel.read("/I_PaymentType", {
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_PaymentType", sData);
                }.bind(that),
                error: function (oError) {
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },
        onSelectPaymentDate: function (oEvent) {
            // Kullanıcı tarih seçtiğinde tetiklenir
            var oDatePicker = oEvent.getSource();
            var oSelectedDate = oDatePicker.getDateValue(); // Seçilen tarihi al
            if (oSelectedDate) {
                // Tarih seçildiyse, date formatına göre işlemler yapabilirsiniz
                var oDateFormat = DateFormat.getInstance({ pattern: "dd/MM/yyyy" });
                var sFormattedDate = oDateFormat.format(oSelectedDate);

                this.oMainModel.setProperty("/selectedPaymentDate", sFormattedDate); // Seçilen tarihi modele kaydet
            } else {
                MessageToast.show("Tarih seçilmedi!");
            }
            var oFragment = this.getView().byId("uploadDialogSet"); // Fragment ID'sini kullanarak
            if (oFragment) {
                var oDatePickerFragment = oFragment.byId("idDatePickerFragment"); // Fragment içerisindeki DatePicker ID'sini doğru ayarlayın
                if (oDatePickerFragment) {
                    oDatePickerFragment.setDateValue(null); // DatePicker'ı temizle
                }
            }
        },

        onSelectBankAccount: function () {
            var selectedBankAccount = this.getView().getModel("mainModel").getProperty("/selectedBankAccount");
            this._oValueHelpDialog.close();
        },
        
        onselectedPaymentType: function () {
            var selectedPaymentType = this.getView().getModel("mainModel").getProperty("/selectedPaymentType");
            this._oValueHelpDialogPayment.close();
        },

        onSelectRadioButton: function (oEvent) {
            var selectedRowData = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedBankAccount", selectedRowData);
        
            // UI üzerindeki radio button'u manuel olarak işaretle
            oEvent.getSource().setSelected(true);
        },
        
        onSelectRadioButtonPayment: function (oEvent) {
            var selectedRowDataPayment = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedPaymentType", selectedRowDataPayment);
        
            // UI üzerindeki radio button'u manuel olarak işaretle
            oEvent.getSource().setSelected(true);
        },


        onSavePress: function () {
            var oMainModel = this.oMainModel;

            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);

            });
            this.oMainModel.setProperty("/SelectedItem", aData);




            var that = this
            var SelectedItems = this.oMainModel.getProperty("/SelectedItems");
            var selectedBankAccount = this.oMainModel.getProperty("/selectedBankAccount");
            var selectedPaymentType = this.oMainModel.getProperty("/selectedPaymentType");
            var sSelectedDate = this.oMainModel.getProperty("/selectedPaymentDate");

            var selectedItems = this.oMainModel.getProperty("/SelectedItems");
            let hasError = false;


            selectedItems.forEach(function (item, index) {
                var paymentDateString = item.Paymentdate; // Örneğin "18/12/2024"
                var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate"); // Örneğin "19/12/2024"

                // İlk tarihi '/' karakterlerinden temizle
                var sanitizedPaymentDateString = paymentDateString.replace(/\./g, ''); // "18122024"
                var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, ''); // "19122024"

                // Her iki tarihi de parçalara ayır
                var paymentYear = sanitizedPaymentDateString.substr(4, 4);  // "2024"
                var paymentMonth = sanitizedPaymentDateString.substr(2, 2); // "12" (0 tabanlı: 11)
                var paymentDate = sanitizedPaymentDateString.substr(0, 2);  // "18"

                var selectedYear = sanitizedSelectedDateString.substr(4, 4);  // "2024"
                var selectedMonth = sanitizedSelectedDateString.substr(2, 2); // "12" (0 tabanlı: 11)
                var selectedDay = sanitizedSelectedDateString.substr(0, 2);  // "19"

                // Date objeleri oluştur
                var paymentDateObj = (paymentYear + paymentMonth + paymentDate);
                var selectedDateObj = (selectedYear + selectedMonth + selectedDay);

                var selectedDateObj = parseInt(selectedDateObj, 10);
                var paymentDateObj = parseInt(paymentDateObj, 10);

                // Koşul: paymentDate, selectedDate'den küçük ya da eşit olamaz
                if (selectedDateObj === paymentDateObj) {
                    // Eğer tarihler eşitse işlemler sorunsuz devam eder
                    console.log("Tarihler eşit, işlem devam ediyor.");
                } else if (selectedDateObj > paymentDateObj) {
                    // Eğer seçilen tarih büyükse işlemler devam eder
                    console.log("Seçilen tarih, belirlenen tarihten büyük, işlem devam ediyor.");
                } else {
                    // Eğer seçilen tarih küçükse hata verilir
                    MessageBox.error(
                        "Seçilen ödeme tarihi, belirlenen ödeme tarihinden daha erken olamaz",
                        {
                            icon: MessageBox.Icon.ERROR,
                            title: "Hata",
                            actions: [MessageBox.Action.OK],
                        }
                    );
                    hasError = true;  // Set error flag
                    return;  // Stop processing further
                }
            });

            // If error occurred, stop further function execution
            if (hasError) {
                return;
            }


            // Ödeme tiplerinin tek bir değer içermesi kontrolü
            let uniquePaymentTypes = [...new Set(SelectedItems.map(item => item.Paymenttype))];
            if (uniquePaymentTypes.length > 1) {
                MessageBox.error("Seçilen satırların ödeme tipleri tek bir değer içermelidir");
                return;
            }
            const selectedPaymentValueLow = selectedPaymentType.value_low; // Seçilen ödeme tipinin value_low kısmı
            if (uniquePaymentTypes[0] !== selectedPaymentValueLow) {
                MessageBox.error("Seçilen Ödeme tipi ile paket içerisindeki ödeme tipi uyuşmamaktadır");
                return;
            }

            // Housebank para birimi
            let houseBankCurrency = selectedBankAccount.BankAccountCurrency;

            // Seçilen para birimlerinin Housebank ile eşleşmesi kontrolü
            let currencies = SelectedItems.map(item => item.Currency);
            let invalidCurrencies = currencies.filter(currency => currency !== houseBankCurrency);

            if (invalidCurrencies.length > 0) {
                MessageBox.error("Seçilen para birimleri ile Ödeme paketi içerisinde ki para birimi uyuşmamaktadır");
                return;
            }
            var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate"); // Örneğin "19/12/2024"

            // İlk tarihi '/' karakterlerinden temizle
            var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, ''); // "19122024"

            // Tarihi parçalara ayır
            var selectedDay = sanitizedSelectedDateString.substr(0, 2);  // "19"
            var selectedMonth = sanitizedSelectedDateString.substr(2, 2); // "12"
            var selectedYear = sanitizedSelectedDateString.substr(4, 4);  // "2024"

            // Date objesi oluştur (string formatında)
            // var selectedDateString = selectedYear + selectedMonth + selectedDay; // "20241219"
            // var selectedDateString = selectedDay + selectedMonth + selectedYear;
            var selectedDateString = selectedDay + "." + selectedMonth + "." + selectedYear;



            const oHeader = {
                Bankaccountinternalid: selectedBankAccount.BankAccountInternalID,
                BankControlKey: selectedBankAccount.BankControlKey,
                Companycode: selectedBankAccount.CompanyCode,
                Housebank: selectedBankAccount.HouseBank,
                Housebankaccount: selectedBankAccount.HouseBankAccount,
                Paymentdatepb: sSelectedDate,
                IBAN: selectedBankAccount.IBAN,
                BankName: selectedBankAccount.BankName,
                Paymenttype: selectedPaymentValueLow,
                sSelectedDate: selectedDateString,
                BankInternalID: selectedBankAccount.BankInternalID
            };

            const aItems = SelectedItems.map((item) => {
                return {
                    Paymentline: item.Paymentline,
                    Paymentorder: item.Paymentorder,
                };
            });

            const oPayload = {
                ...oHeader,
                to_Line: aItems
            };

            var oModel = this.getView().getModel();

            oModel.create("/PYMBATCH_Bank", oPayload, {
                success: function (oData) {

                    oMainModel.setProperty("/BankValues", oData);
                    MessageBox.success("Tayin Etme işlemi başarılı.", {
                        onClose: function () {
                            that.ItemStatus();
                            that._closeAndClearDialog();
                        }.bind(that)
                    });
                },
                error: function (oError) {
                    MessageBox.error("Daha önce tayin edilen kalem seçtiniz, lütfen kontrol ediniz.");
                }
            });
        },

        ItemStatus: function () {
            var oMainModel = this.oMainModel;
            var aSelectedItems = oMainModel.getProperty("/SelectedItems");
            var oModel = this.getView().getModel();
            var that = this

            aSelectedItems.forEach(function (oItem) {
                var sKeyPath = oModel.createKey("/Items", {
                    Paymentorder: oItem.Paymentorder,
                    Paymentline: oItem.Paymentline
                });

                oModel.read(sKeyPath, {
                    success: function (oData, oResponse) {
                        var sETag = oResponse.headers["etag"];

                        var oPayload = {
                            Paymentorder: oItem.Paymentorder,
                            Paymentline: oItem.Paymentline,
                            Status: "X"
                        };

                        oModel.update(sKeyPath, oPayload, {
                            headers: {
                                "If-Match": sETag
                            },
                            success: function () {
                                that.TotalValues(aSelectedItems);
                            }.bind(that),
                            error: function () {
                                MessageBox.error("Status güncellemesi sırasında bir hata oluştu.");
                            }
                        });
                    },
                    error: function () {
                        MessageBox.error("ETag alınırken bir hata oluştu.");
                    }
                });
            });
        },


        TotalValues: function (aSelectedItems) {
            var oMainModel = this.oMainModel;
            // var aSelectedItems = oMainModel.getProperty("/SelectedItems");
            var BankValues = oMainModel.getProperty("/BankValues");
            var sPaymentbatch = BankValues.Paymentbatch;
            var oModel = this.getView().getModel();

            var totalitem = aSelectedItems.length;
            var formattedTotalItem = totalitem.toString()

            var totalAmount = 0;

            // Toplamı hesapla (string veriyi float'a dönüştür ve topla)
            aSelectedItems.forEach(function (oItem) {
                if (oItem.Amount) {
                    // Amount değerini virgül yerine nokta kullanarak sayıya çevir
                    var itemAmount = parseFloat(oItem.Amount.replace(",", "."));
                    totalAmount += itemAmount;
                }
            });
            var formattedTotalAmount = totalAmount.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });


            var sKeyPath = oModel.createKey("/PYMBATCH_Bank", {
                Paymentbatch: sPaymentbatch,
            });

            oModel.read(sKeyPath, {
                success: function (oData, oResponse) {
                    // var sETag = oResponse.headers["etag"];

                    var oPayload = {
                        Paymentbatch: BankValues.Paymentbatch,
                        TotalItem: formattedTotalItem,
                        TotalAmount: formattedTotalAmount
                    };

                    oModel.update(sKeyPath, oPayload, {
                        // headers: {
                        //     "If-Match": sETag
                        // },
                        success: function () {
                        },
                        error: function () {
                            MessageBox.error("Status güncellemesi sırasında bir hata oluştu.");
                        }
                    });
                },
                error: function () {
                    MessageBox.error("ETag alınırken bir hata oluştu.");
                }
            });

        },


        _closeAndClearDialog: function () {
            if (this.pDialog) {
                this.pDialog.close();
            }

            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/SelectedItems", []);
            this.oMainModel.setProperty("/selectedPaymentType", []);
        },



        onCloseValueHelpDialog: function () {
            this._oValueHelpDialogPayment.close();
        },

        onCloseValueHelpDialogs: function () {
            this._oValueHelpDialog.close();
        },

        onCloseDialog: function () {
            this.pDialog.close();
        },

        onTabSelect: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("selectedKey");
            var oModel = this.getModel("viewModel");

            if (sSelectedKey === "tab0") {
                oModel.setProperty("/assignButtonEnabled", false); // Birinci sekme için inaktif
            } else {
                oModel.setProperty("/assignButtonEnabled", true); // Diğer sekmeler için aktif
            }
        },

        // onFilterChange: function (oEvent) {

        //     // IBAN giriş değerini al
        //     var sQuery = oEvent.getParameter("value");

        //     // Fragment içindeki tabloyu bul
        //     var oTable = document.getElementById("responsiveTable");
        //     var oBinding = oTable.getBinding("items");

        //     // Filtre oluştur
        //     var aFilters = [];
        //     if (sQuery) {
        //         aFilters.push(new sap.ui.model.Filter("IBAN", sap.ui.model.FilterOperator.Contains, sQuery));
        //     }

        //     // Filtreleri binding'e uygula
        //     oBinding.filter(aFilters);
        // },

        onApplyFilters: function (oEvent) {
            var oModel = this.getView().getModel("mainModel");
        
            // Eğer tüm veriler daha önce saklanmadıysa, sakla
            var aAllData = oModel.getProperty("/AllData"); 
            if (!aAllData) {
                aAllData = oModel.getProperty("/I_HouseBankAccountStdVH");
                oModel.setProperty("/AllData", aAllData); 
            }
        
            // Filtre alanlarındaki değerleri al
            var sCurrency = sap.ui.getCore().byId("currencyFilter") ? sap.ui.getCore().byId("currencyFilter").getValue().toUpperCase() : "";
            var sIban = sap.ui.getCore().byId("ibanFilter") ? sap.ui.getCore().byId("ibanFilter").getValue().toUpperCase() : "";
            var sCompanyCode = sap.ui.getCore().byId("companyCodeFilter") ? sap.ui.getCore().byId("companyCodeFilter").getValue().toUpperCase() : "";
            var sCompanyName = sap.ui.getCore().byId("companyNameFilter") ? sap.ui.getCore().byId("companyNameFilter").getValue().toUpperCase() : "";
            var sAccountName = sap.ui.getCore().byId("accountNameFilter") ? sap.ui.getCore().byId("accountNameFilter").getValue().toUpperCase() : "";
            var sAccountNumber = sap.ui.getCore().byId("accountNumberFilter") ? sap.ui.getCore().byId("accountNumberFilter").getValue().toUpperCase() : "";
            var sBankCode = sap.ui.getCore().byId("bankCodeFilter") ? sap.ui.getCore().byId("bankCodeFilter").getValue().toUpperCase() : "";
            var sBankName = sap.ui.getCore().byId("bankNameFilter") ? sap.ui.getCore().byId("bankNameFilter").getValue().toUpperCase() : "";
        
            // Model üzerinden filtreleme
            var aFilteredData = aAllData.filter(function (item) {
                return (
                    (!sIban || (item.IBAN && item.IBAN.toUpperCase().includes(sIban))) &&
                    (!sCurrency || (item.BankAccountCurrency && item.BankAccountCurrency.toUpperCase().includes(sCurrency))) &&
                    (!sCompanyCode || (item.CompanyCode && item.CompanyCode.toUpperCase().includes(sCompanyCode))) &&
                    (!sCompanyName || (item.CompanyCodeName && item.CompanyCodeName.toUpperCase().includes(sCompanyName))) &&
                    (!sAccountName || (item.BankAccountDescription && item.BankAccountDescription.toUpperCase().includes(sAccountName))) &&
                    (!sAccountNumber || (item.BankAccountNumber && item.BankAccountNumber.toUpperCase().includes(sAccountNumber))) &&
                    (!sBankCode || (item.BankNumber && item.BankNumber.toUpperCase().includes(sBankCode))) &&
                    (!sBankName || (item.BankName && item.BankName.toUpperCase().includes(sBankName)))
                );
            });
        
            // Filtrelenmiş veriyi modele kaydet
            oModel.setProperty("/I_HouseBankAccountStdVH", aFilteredData);
        },
        
        _resetDialogData: function () {
            // Modeldeki ilgili alanları sıfırla
            this.oMainModel.setProperty("/selectedBankAccount", {}); 
            this.oMainModel.setProperty("/selectedPaymentType", {}); 
            this.oMainModel.setProperty("/selectedPaymentDate", "");
        
            // Fragment içerisindeki filtre inputlarını temizle
            var oView = this.getView();
            var oFragment = oView.byId("uploadDialogSet"); // Fragment ID
            
            if (oFragment) {
                var oFilters = [
                    "currencyFilter", 
                    "ibanFilter", 
                    "companyCodeFilter", 
                    "companyNameFilter",
                    "accountNameFilter",
                    "accountNumberFilter",
                    "bankCodeFilter",
                    "bankNameFilter"
                ];
        
                // Filtrelerin ID'lerini tek tek temizle
                oFilters.forEach(function (sFilterId) {
                    var oInput = sap.ui.getCore().byId(sFilterId);
                    if (oInput) {
                        oInput.setValue(""); // Input alanını temizle
                    }
                });
            }
        },
        
        
        
        onInputToUpperCase: function (oEvent) {
            var oInput = oEvent.getSource();
            var sValue = oInput.getValue().toUpperCase(); // Metni büyük harfe çevir
            oInput.setValue(sValue); // Input değerini güncelle
        },
        

        hideBusyIndicator: function () {
            BusyIndicator.hide();
        },
        showBusyIndicator: function (iDuration, iDelay) {
            BusyIndicator.show(iDelay);
            if (iDuration && iDuration > 0) {
                if (this._sTimeoutId) {
                    clearTimeout(this._sTimeoutId);
                    this._sTimeoutId = null;
                }
                this._sTimeoutId = setTimeout(
                    function () {
                        this.hideBusyIndicator();
                    }.bind(this),
                    iDuration
                );
            }
        },


    };
});