# -*- mode: python; coding: utf-8 -*-
#
# Copyright (C) 1990 - 2016 CONTACT Software GmbH
# All rights reserved.
# http://www.contact.de/

__docformat__ = "restructuredtext en"
__revision__ = "$Id: main.py 142800 2016-06-17 12:53:51Z js $"

import os
from cdb import rte
from cdb import sig

from cs.platform.web import static
from cs.platform.web.root import Root

from cs.web.components.base.main import BaseApp
from cs.web.components.base.main import BaseModel


class Ppc_machine_capacityApp(BaseApp):
    pass


@Root.mount(app=Ppc_machine_capacityApp, path="/kalyani.iot/ppc_machine_capacity")
def _mount_app():
    return Ppc_machine_capacityApp()


@Ppc_machine_capacityApp.view(model=BaseModel, name="document_title", internal=True)
def default_document_title(self, request):
    return "PPC Machine Capacity"


@Ppc_machine_capacityApp.view(model=BaseModel, name="app_component", internal=True)
def _setup(self, request):
    request.app.include("kalyani-iot-ppc-machining-ppc_machine_capacity", "0.0.1")
    return "kalyani-iot-ppc-machining-ppc_machine_capacity-MainComponent"


@Ppc_machine_capacityApp.view(model=BaseModel, name="base_path", internal=True)
def get_base_path(self, request):
    return request.path


#Assembly route

class Assembly(BaseApp):
    pass

@Root.mount(app=Assembly, path="/kalyani.iot/assembly")
def _mount_app():
    return Assembly()


@Assembly.view(model=BaseModel, name="document_title", internal=True)
def default_document_title(self, request):
    return "Operation"


@Assembly.view(model=BaseModel, name="app_component", internal=True)
def _setup(self, request):
    request.app.include("kalyani-iot-ppc-machining-ppc_machine_capacity", "0.0.1")
    return "kalyani-iot-ppc-machining-ppc_machine_capacity-Assemblypg"


@Assembly.view(model=BaseModel, name="base_path", internal=True)
def get_base_path(self, request):
    return request.path



@sig.connect(rte.APPLICATIONS_LOADED_HOOK)
def _register_libraries():
    lib = static.Library("kalyani-iot-ppc-machining-ppc_machine_capacity", "0.0.1",
                         os.path.join(os.path.dirname(__file__), 'js', 'build'))
    lib.add_file("kalyani-iot-ppc-machining-ppc_machine_capacity.js")
    lib.add_file("kalyani-iot-ppc-machining-ppc_machine_capacity.js.map")
    static.Registry().add(lib)
